import { useCallback, useEffect, useRef, useState } from 'react';

export type BlowStatus =
  | 'idle'
  | 'requesting'
  | 'listening'
  | 'detected'
  | 'denied'
  | 'unsupported';

export function useBlowDetector(onBlowDetected: () => void) {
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
  const sustainedFramesRef = useRef(0);
  const callbackRef = useRef(onBlowDetected);
  callbackRef.current = onBlowDetected;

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
    setLevel(0);
  }, []);

  const startListening = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('unsupported');
      return;
    }
    stopListening();
    setStatus('requesting');
    sustainedFramesRef.current = 0;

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

      const data = new Uint8Array(analyser.frequencyBinCount);
      setStatus('listening');

      const tick = () => {
        analyser.getByteFrequencyData(data);
        // Blowing air emphasizes low-to-mid frequency turbulence (bins 1..18)
        let lowSum = 0;
        for (let i = 1; i < 18; i++) lowSum += data[i];
        const avg = lowSum / 17 / 255;
        setLevel(Math.min(1, avg * 2.2));

        if (avg > 0.24) {
          sustainedFramesRef.current += 1;
        } else {
          sustainedFramesRef.current = Math.max(0, sustainedFramesRef.current - 1);
        }

        if (sustainedFramesRef.current >= 10) {
          setStatus('detected');
          stopListening();
          callbackRef.current();
          return;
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

  useEffect(() => stopListening, [stopListening]);

  return { status, level, startListening, stopListening, reset };
}
