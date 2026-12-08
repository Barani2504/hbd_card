import { useCallback, useEffect, useRef, useState } from 'react';

export type BlowStatus =
  | 'idle'
  | 'requesting'
  | 'listening'
  | 'detected'
  | 'denied'
  | 'unsupported';

const CALIBRATION_MS = 350;
const SUSTAINED_BLOW_MS = 180;

export interface BlowThresholdResult {
  rmsThreshold: number;
  bandThreshold: number;
  isBlowFrame: boolean;
  level: number;
}

/**
 * Computes noise-floor-aware breath detection thresholds.
 * Uses an additive dB delta for FFT bins (avoiding unreachable >1.0 thresholds in noisy rooms)
 * alongside linear time-domain RMS so gentle laptop/mobile breaths still register reliably.
 */
export function evaluateBlowFrame(
  rms: number,
  bandEnergy: number,
  noiseRms: number,
  noiseBand: number
): BlowThresholdResult {
  const safeNoiseRms = Math.min(noiseRms, 0.08);
  const safeNoiseBand = Math.min(noiseBand, 0.8);

  const rmsThreshold = Math.min(0.16, Math.max(0.02, safeNoiseRms * 1.65 + 0.008));
  const bandThreshold = Math.min(0.9, Math.max(0.1, safeNoiseBand + 0.075));

  const isBlowFrame =
    (rms > rmsThreshold && bandEnergy > bandThreshold) ||
    rms > Math.max(0.075, safeNoiseRms * 2.4 + 0.02);

  const rmsProgress = Math.max(0, rms - safeNoiseRms) / Math.max(0.02, rmsThreshold - safeNoiseRms);
  const bandProgress =
    Math.max(0, bandEnergy - safeNoiseBand) / Math.max(0.06, bandThreshold - safeNoiseBand);
  const level = Math.min(1, Math.max(0, Math.max(rmsProgress * 0.85, (rmsProgress + bandProgress) * 0.5)));

  return { rmsThreshold, bandThreshold, isBlowFrame, level };
}

export function useBlowDetector(
  onBlowDetected: () => void,
  onDuckAudio?: (duck: boolean) => void
) {
  const [status, setStatus] = useState<BlowStatus>(() => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return 'unsupported';
    }
    return 'idle';
  });
  const [level, setLevel] = useState(0);

  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const attemptIdRef = useRef(0);
  const callbackRef = useRef(onBlowDetected);
  const duckRef = useRef(onDuckAudio);
  callbackRef.current = onBlowDetected;
  duckRef.current = onDuckAudio;

  const stopListening = useCallback(() => {
    attemptIdRef.current += 1;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (ctxRef.current && ctxRef.current.state !== 'closed') {
      void ctxRef.current.close();
      ctxRef.current = null;
    }
    duckRef.current?.(false);
    setLevel(0);
  }, []);

  const startListening = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('unsupported');
      return;
    }
    stopListening();
    const myAttemptId = attemptIdRef.current;
    setStatus('requesting');
    duckRef.current?.(true);

    try {
      let stream: MediaStream;
      try {
        // Request raw audio first; fall back cleanly to default audio if constraints are rejected
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
        });
      } catch (firstErr) {
        const name = (firstErr as { name?: string })?.name;
        if (name === 'OverconstrainedError' || name === 'TypeError') {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        } else {
          throw firstErr;
        }
      }

      if (myAttemptId !== attemptIdRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        stopListening();
        setStatus('unsupported');
        return;
      }

      const ctx = new AudioCtx();
      ctxRef.current = ctx;
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        await ctx.resume();
      }
      if (myAttemptId !== attemptIdRef.current) {
        stopListening();
        return;
      }

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      if ('smoothingTimeConstant' in analyser) {
        analyser.smoothingTimeConstant = 0.35;
      }
      source.connect(analyser);

      const freqData = new Uint8Array(analyser.frequencyBinCount);
      const timeData = new Uint8Array(analyser.fftSize);
      const startTime = performance.now();

      const calRmsSamples: number[] = [];
      const calBandSamples: number[] = [];
      let blowStartMs: number | null = null;
      let calmFloorRms = 0.02;
      let calmFloorBand = 0.08;
      let floorLocked = false;

      setStatus('listening');

      const tick = () => {
        if (myAttemptId !== attemptIdRef.current) return;
        const now = performance.now();
        analyser.getByteFrequencyData(freqData);
        analyser.getByteTimeDomainData(timeData);

        let sq = 0;
        for (let i = 0; i < timeData.length; i++) {
          const norm = (timeData[i] - 128) / 128;
          sq += norm * norm;
        }
        const rms = Math.sqrt(sq / timeData.length);

        // Low/mid breath turbulence band (bins 1..14)
        let bandSum = 0;
        const binEnd = Math.min(14, freqData.length);
        for (let i = 1; i < binEnd; i++) bandSum += freqData[i];
        const bandEnergy = bandSum / Math.max(1, binEnd - 1) / 255;

        const elapsed = now - startTime;
        if (elapsed < CALIBRATION_MS) {
          calRmsSamples.push(rms);
          calBandSamples.push(bandEnergy);
          setLevel(0.06);
          rafRef.current = requestAnimationFrame(tick);
          return;
        }

        if (!floorLocked) {
          floorLocked = true;
          if (calRmsSamples.length > 0) {
            const sortedRms = [...calRmsSamples].sort((a, b) => a - b);
            const sortedBand = [...calBandSamples].sort((a, b) => a - b);
            // 35th percentile resists calibrating to an early breath or button click
            const idx = Math.floor(sortedRms.length * 0.35);
            calmFloorRms = sortedRms[idx] ?? 0.02;
            calmFloorBand = sortedBand[idx] ?? 0.08;
          }
        }

        const evalRes = evaluateBlowFrame(rms, bandEnergy, calmFloorRms, calmFloorBand);
        setLevel(evalRes.level);

        if (evalRes.isBlowFrame) {
          if (blowStartMs === null) blowStartMs = now;
          if (now - blowStartMs >= SUSTAINED_BLOW_MS) {
            setStatus('detected');
            stopListening();
            callbackRef.current();
            return;
          }
        } else {
          blowStartMs = null;
        }

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    } catch {
      stopListening();
      setStatus('denied');
    }
  }, [stopListening]);

  const reset = useCallback(() => {
    stopListening();
    const supported =
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices) &&
      typeof navigator.mediaDevices.getUserMedia === 'function';
    setStatus(supported ? 'idle' : 'unsupported');
  }, [stopListening]);

  // Stop listening automatically when tab becomes hidden or on unmount
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) {
        stopListening();
        setStatus((prev) => (prev === 'listening' || prev === 'requesting' ? 'idle' : prev));
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      stopListening();
    };
  }, [stopListening]);

  return { status, level, startListening, stopListening, reset };
}
