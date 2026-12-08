import { useCallback, useEffect, useRef, useState } from 'react';

export type BlowStatus =
  | 'idle'
  | 'requesting'
  | 'listening'
  | 'detected'
  | 'denied'
  | 'unsupported';

const CALIBRATION_MS = 400;
const SUSTAINED_BLOW_MS = 250;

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
  const callbackRef = useRef(onBlowDetected);
  const duckRef = useRef(onDuckAudio);
  callbackRef.current = onBlowDetected;
  duckRef.current = onDuckAudio;

  const stopListening = useCallback(() => {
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
    setStatus('requesting');
    duckRef.current?.(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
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
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const freqData = new Uint8Array(analyser.frequencyBinCount);
      const timeData = new Uint8Array(analyser.fftSize);
      const startTime = performance.now();

      let calSamples = 0;
      let calRmsSum = 0;
      let calBandSum = 0;
      let blowStartMs: number | null = null;

      setStatus('listening');

      const tick = () => {
        const now = performance.now();
        analyser.getByteFrequencyData(freqData);
        analyser.getByteTimeDomainData(timeData);

        // Compute time-domain RMS
        let sq = 0;
        for (let i = 0; i < timeData.length; i++) {
          const norm = (timeData[i] - 128) / 128;
          sq += norm * norm;
        }
        const rms = Math.sqrt(sq / timeData.length);

        // Low/mid turbulence band (bins 1..22)
        let bandSum = 0;
        for (let i = 1; i < 22; i++) bandSum += freqData[i];
        const bandEnergy = bandSum / 21 / 255;

        const elapsed = now - startTime;
        if (elapsed < CALIBRATION_MS) {
          calSamples += 1;
          calRmsSum += rms;
          calBandSum += bandEnergy;
          setLevel(0.05);
          rafRef.current = requestAnimationFrame(tick);
          return;
        }

        const noiseRms = calSamples > 0 ? calRmsSum / calSamples : 0.02;
        const noiseBand = calSamples > 0 ? calBandSum / calSamples : 0.08;

        const rmsThreshold = Math.max(0.055, noiseRms * 2.1);
        const bandThreshold = Math.max(0.16, noiseBand * 1.85);

        const levelRatio = Math.min(1, Math.max(bandEnergy / Math.max(0.25, bandThreshold * 1.4), rms / 0.25));
        setLevel(levelRatio);

        if (rms > rmsThreshold && bandEnergy > bandThreshold) {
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
