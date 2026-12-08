import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export type SfxName = 'switch' | 'door' | 'spooky' | 'gift' | 'blow' | 'confetti' | 'chime';
export type AmbientMood = 'none' | 'calm' | 'spooky' | 'party';

export const MUTE_KEY = 'hbd-muted';
const BASE_MASTER_GAIN = 0.45;
const DUCKED_MASTER_GAIN = 0.07;

const WAV_URLS: Partial<Record<SfxName | 'ambient', string>> = {
  switch: '/audio/switch.wav',
  door: '/audio/door.wav',
  spooky: '/audio/spooky.wav',
  gift: '/audio/gift.wav',
  blow: '/audio/blow.wav',
  ambient: '/audio/ambient.wav',
};

const HBD_NOTES: Array<[number, number]> = [
  [261.63, 0.45],
  [261.63, 0.25],
  [293.66, 0.7],
  [261.63, 0.7],
  [349.23, 0.7],
  [329.63, 1.2],
  [261.63, 0.45],
  [261.63, 0.25],
  [293.66, 0.7],
  [261.63, 0.7],
  [392.0, 0.7],
  [349.23, 1.2],
  [261.63, 0.45],
  [261.63, 0.25],
  [523.25, 0.7],
  [440.0, 0.7],
  [349.23, 0.7],
  [329.63, 0.7],
  [293.66, 1.1],
  [466.16, 0.45],
  [466.16, 0.25],
  [440.0, 0.7],
  [349.23, 0.7],
  [392.0, 0.7],
  [349.23, 1.4],
];

const CALM_CHORDS = [261.63, 329.63, 392.0, 493.88, 523.25];
const SPOOKY_NOTES = [220.0, 233.08, 261.63, 311.13, 207.65];

export function resolveInitialMuted(storage?: Pick<Storage, 'getItem'> | null): boolean {
  try {
    return storage?.getItem(MUTE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function computeMasterGainValue(muted: boolean, ducked: boolean): number {
  if (muted) return 0;
  return ducked ? DUCKED_MASTER_GAIN : BASE_MASTER_GAIN;
}

export function useAudioEngine() {
  const ctxRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const buffersRef = useRef<Partial<Record<SfxName | 'ambient', AudioBuffer>>>({});
  const ambientSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const loadingBuffersRef = useRef(false);
  const loopTimerRef = useRef<number | null>(null);
  const noteIdxRef = useRef(0);
  const moodRef = useRef<AmbientMood>('none');
  const duckedRef = useRef(false);
  const songRef = useRef<HTMLAudioElement | null>(null);
  const songPlayingRef = useRef(false);

  const [unlocked, setUnlocked] = useState(false);
  const [muted, setMuted] = useState<boolean>(() =>
    resolveInitialMuted(typeof window !== 'undefined' ? window.localStorage : null)
  );
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const syncMasterGain = useCallback(() => {
    if (masterRef.current && ctxRef.current) {
      const target = computeMasterGainValue(mutedRef.current, duckedRef.current);
      masterRef.current.gain.setTargetAtTime(target, ctxRef.current.currentTime, 0.06);
    }
  }, []);

  const preloadWavBuffers = useCallback(async (ctx: AudioContext) => {
    if (loadingBuffersRef.current) return;
    loadingBuffersRef.current = true;
    await Promise.all(
      (Object.entries(WAV_URLS) as Array<[SfxName | 'ambient', string]>).map(
        async ([key, url]) => {
          try {
            const res = await fetch(url);
            if (!res.ok) return;
            const arr = await res.arrayBuffer();
            const decoded = await ctx.decodeAudioData(arr);
            buffersRef.current[key] = decoded;
          } catch {
            // Fall back to procedural synth
          }
        }
      )
    );
  }, []);

  const ensureContext = useCallback(() => {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!ctxRef.current) {
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = computeMasterGainValue(mutedRef.current, duckedRef.current);
      master.connect(ctx.destination);
      ctxRef.current = ctx;
      masterRef.current = master;
      void preloadWavBuffers(ctx);
    }
    return ctxRef.current;
  }, [preloadWavBuffers]);

  useEffect(() => {
    mutedRef.current = muted;
    syncMasterGain();
    try {
      localStorage.setItem(MUTE_KEY, String(muted));
    } catch {
      // ignore
    }
  }, [muted, syncMasterGain]);

  const setDucking = useCallback(
    (duck: boolean) => {
      duckedRef.current = duck;
      syncMasterGain();
    },
    [syncMasterGain]
  );

  const unlock = useCallback(
    async (startMuted?: boolean) => {
      const nextMuted = typeof startMuted === 'boolean' ? startMuted : mutedRef.current;
      mutedRef.current = nextMuted;
      setMuted(nextMuted);
      const ctx = ensureContext();
      if (!nextMuted && ctx && ctx.state === 'suspended') {
        try {
          await ctx.resume();
        } catch {
          // ignore autoplay error
        }
      }
      syncMasterGain();
      setUnlocked(true);
    },
    [ensureContext, syncMasterGain]
  );

  const toggleMute = useCallback(() => {
    const nextMuted = !mutedRef.current;
    mutedRef.current = nextMuted;
    setMuted(nextMuted);
    const ctx = ensureContext();
    if (!nextMuted && ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
    if (songRef.current) {
      songRef.current.muted = nextMuted;
      if (!nextMuted && songPlayingRef.current && songRef.current.paused) {
        void songRef.current.play().catch(() => {});
      }
    }
    syncMasterGain();
  }, [ensureContext, syncMasterGain]);

  const playTone = useCallback(
    (
      freq: number,
      duration: number,
      type: OscillatorType = 'sine',
      gainLevel = 0.2,
      delay = 0
    ) => {
      const ctx = ctxRef.current;
      const master = masterRef.current;
      if (!ctx || !master || mutedRef.current || ctx.state !== 'running') return;

      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(gainLevel, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

      osc.connect(gain);
      gain.connect(master);
      osc.start(t0);
      osc.stop(t0 + duration + 0.03);
    },
    []
  );

  const playSfx = useCallback(
    (name: SfxName) => {
      const ctx = ctxRef.current;
      const master = masterRef.current;
      if (!ctx || !master || mutedRef.current || ctx.state !== 'running') return;

      // Prefer decoded CC0 WAV buffer when available
      const buf = buffersRef.current[name];
      if (buf) {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const g = ctx.createGain();
        g.gain.value = 0.85;
        src.connect(g);
        g.connect(master);
        src.start();
        return;
      }

      switch (name) {
        case 'switch': {
          playTone(920, 0.06, 'triangle', 0.25, 0);
          playTone(1380, 0.09, 'sine', 0.2, 0.04);
          break;
        }
        case 'door': {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          const t0 = ctx.currentTime;
          osc.frequency.setValueAtTime(140, t0);
          osc.frequency.exponentialRampToValueAtTime(92, t0 + 0.35);
          gain.gain.setValueAtTime(0.12, t0);
          gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.38);
          osc.connect(gain);
          gain.connect(master);
          osc.start(t0);
          osc.stop(t0 + 0.4);
          break;
        }
        case 'spooky': {
          playTone(311.13, 0.55, 'sine', 0.14, 0);
          playTone(233.08, 0.65, 'triangle', 0.12, 0.15);
          break;
        }
        case 'gift': {
          [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) =>
            playTone(f, 0.28, 'triangle', 0.2, idx * 0.07)
          );
          break;
        }
        case 'blow': {
          const len = Math.floor(ctx.sampleRate * 0.45);
          const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
          const data = buffer.getChannelData(0);
          for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
          const src = ctx.createBufferSource();
          src.buffer = buffer;
          const filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.value = 500;
          const gain = ctx.createGain();
          const t0 = ctx.currentTime;
          gain.gain.setValueAtTime(0.28, t0);
          gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.45);
          src.connect(filter);
          filter.connect(gain);
          gain.connect(master);
          src.start(t0);
          break;
        }
        case 'confetti': {
          [587.33, 739.99, 880, 1174.66].forEach((f, idx) =>
            playTone(f, 0.35, 'sine', 0.18, idx * 0.05)
          );
          break;
        }
        case 'chime': {
          playTone(783.99, 0.3, 'sine', 0.16, 0);
          playTone(1046.5, 0.4, 'sine', 0.15, 0.09);
          break;
        }
      }
    },
    [playTone]
  );

  const stopAmbient = useCallback(() => {
    if (loopTimerRef.current !== null) {
      window.clearTimeout(loopTimerRef.current);
      loopTimerRef.current = null;
    }
    if (ambientSourceRef.current) {
      try {
        ambientSourceRef.current.stop();
      } catch {
        // ignore already stopped
      }
      ambientSourceRef.current = null;
    }
  }, []);

  const stopSong = useCallback(() => {
    songPlayingRef.current = false;
    if (songRef.current) {
      songRef.current.pause();
      songRef.current.currentTime = 0;
    }
  }, []);

  const playSong = useCallback(() => {
    if (typeof Audio === 'undefined') return;
    songPlayingRef.current = true;
    moodRef.current = 'none';
    stopAmbient();
    if (!songRef.current) {
      const el = new Audio('/audio/Magale.mp3');
      el.preload = 'auto';
      el.volume = 0.85;
      el.addEventListener('ended', () => {
        songPlayingRef.current = false;
      });
      songRef.current = el;
    }
    songRef.current.muted = mutedRef.current;
    songRef.current.currentTime = 0;
    void songRef.current.play().catch(() => {});
  }, [stopAmbient]);

  const setAmbientMood = useCallback(
    (mood: AmbientMood) => {
      if (songPlayingRef.current) {
        return;
      }
      if (moodRef.current === mood && (loopTimerRef.current !== null || ambientSourceRef.current !== null)) {
        return;
      }
      moodRef.current = mood;
      noteIdxRef.current = 0;
      stopAmbient();
      if (mood === 'none') return;

      // Use decoded ambient WAV loop for calm background when ready
      const ctx = ctxRef.current;
      const master = masterRef.current;
      const ambBuf = buffersRef.current.ambient;
      if (mood === 'calm' && ambBuf && ctx && master && ctx.state === 'running') {
        const src = ctx.createBufferSource();
        src.buffer = ambBuf;
        src.loop = true;
        const g = ctx.createGain();
        g.gain.value = 0.25;
        src.connect(g);
        g.connect(master);
        src.start();
        ambientSourceRef.current = src;
        return;
      }

      const step = () => {
        if (moodRef.current === 'none') return;
        let waitMs = 950;

        if (!document.hidden && !mutedRef.current && ctxRef.current?.state === 'running') {
          if (moodRef.current === 'party') {
            const [freq, beats] = HBD_NOTES[noteIdxRef.current % HBD_NOTES.length];
            playTone(freq, beats * 0.85, 'triangle', 0.11, 0);
            playTone(freq * 0.5, beats * 0.9, 'sine', 0.06, 0);
            noteIdxRef.current += 1;
            waitMs = Math.round(beats * 560);
          } else if (moodRef.current === 'spooky') {
            const freq = SPOOKY_NOTES[noteIdxRef.current % SPOOKY_NOTES.length];
            playTone(freq, 1.3, 'sine', 0.07, 0);
            noteIdxRef.current += 1;
            waitMs = 1400;
          } else {
            const freq = CALM_CHORDS[noteIdxRef.current % CALM_CHORDS.length];
            playTone(freq, 1.4, 'sine', 0.06, 0);
            noteIdxRef.current += 1;
            waitMs = 1350;
          }
        }

        loopTimerRef.current = window.setTimeout(step, waitMs);
      };

      loopTimerRef.current = window.setTimeout(step, 350);
    },
    [playTone, stopAmbient]
  );

  useEffect(() => {
    return () => {
      stopAmbient();
      stopSong();
      if (ctxRef.current && ctxRef.current.state !== 'closed') {
        void ctxRef.current.close();
      }
    };
  }, [stopAmbient, stopSong]);

  return useMemo(
    () => ({
      unlocked,
      muted,
      unlock,
      toggleMute,
      playSfx,
      playSong,
      stopSong,
      setAmbientMood,
      setDucking,
    }),
    [unlocked, muted, unlock, toggleMute, playSfx, playSong, stopSong, setAmbientMood, setDucking]
  );
}
