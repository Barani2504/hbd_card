import { useCallback, useMemo, useSyncExternalStore } from 'react';
import {
  evaluateCountdown,
  getZonedMidnightUtcMs,
  normalizeTimeZone,
  parseBirthdayDate,
  type CardMode,
  type CountdownEvaluation,
} from '../lib/timer';

// Shared second-aligned clock store so only CountdownHUD subscribes to per-second ticks
const listeners = new Set<() => void>();
let currentSecondEpoch = Math.floor(Date.now() / 1000) * 1000;
let timerId: number | null = null;
let visibilityBound = false;

function scheduleNextSecond() {
  if (typeof window === 'undefined' || listeners.size === 0) return;
  const now = Date.now();
  currentSecondEpoch = Math.floor(now / 1000) * 1000;
  const delay = Math.max(50, 1000 - (now % 1000) + 10);
  timerId = window.setTimeout(() => {
    currentSecondEpoch = Math.floor(Date.now() / 1000) * 1000;
    for (const listener of listeners) listener();
    scheduleNextSecond();
  }, delay);
}

function handleVisibility() {
  if (typeof document !== 'undefined' && !document.hidden) {
    if (timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
    }
    currentSecondEpoch = Math.floor(Date.now() / 1000) * 1000;
    for (const listener of listeners) listener();
    scheduleNextSecond();
  }
}

function subscribeSecondClock(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    currentSecondEpoch = Math.floor(Date.now() / 1000) * 1000;
    scheduleNextSecond();
    if (!visibilityBound && typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
      window.addEventListener('focus', handleVisibility);
      visibilityBound = true;
    }
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
      if (visibilityBound && typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
        window.removeEventListener('focus', handleVisibility);
        visibilityBound = false;
      }
    }
  };
}

function getSecondSnapshot(): number {
  return currentSecondEpoch;
}

function getServerSnapshot(): number {
  return 0;
}

/**
 * Used ONLY inside CountdownHUD to tick smoothly on second boundaries without re-rendering App.
 */
export function useCountdown(options: {
  birthdayDate: string;
  birthYear: number;
  timeZone: string;
  forceParty?: boolean;
}): CountdownEvaluation {
  const nowMs = useSyncExternalStore(
    subscribeSecondClock,
    getSecondSnapshot,
    getServerSnapshot
  );

  return useMemo(
    () =>
      evaluateCountdown({
        birthdayDate: options.birthdayDate,
        birthYear: options.birthYear,
        timeZone: options.timeZone,
        nowMs: nowMs || Date.now(),
        forceParty: options.forceParty,
      }),
    [options.birthdayDate, options.birthYear, options.timeZone, options.forceParty, nowMs]
  );
}

// Coarse mode subscription for App: updates ONLY when mode flips (e.g. midnight rollover)
const modeListeners = new Set<() => void>();

function subscribeNoop(listener: () => void) {
  modeListeners.add(listener);
  return () => {
    modeListeners.delete(listener);
  };
}

/**
 * Subscribes App only to the coarse CardMode ('explore' | 'countdown' | 'celebration'),
 * scheduling a single timeout for the exact midnight rollover instead of ticking 4x/s.
 */
export function useCoarseCardMode(options: {
  birthdayDate: string;
  birthYear: number;
  timeZone: string;
  forceParty?: boolean;
}): CountdownEvaluation {
  const tz = normalizeTimeZone(options.timeZone);
  const parsed = parseBirthdayDate(options.birthdayDate, { timeZone: tz });
  const targetMs = parsed
    ? getZonedMidnightUtcMs(parsed.year, parsed.month, parsed.day, tz)
    : null;

  const subscribeMidnight = useCallback(
    (onChange: () => void) => {
      const unsub = subscribeNoop(onChange);
      if (targetMs === null || typeof window === 'undefined') return unsub;
      let timeoutId: number | null = null;
      const schedule = () => {
        const remaining = targetMs - Date.now();
        if (remaining <= 0) {
          onChange();
          return;
        }
        // Clamp to 32-bit timer max and re-check if timer wakes slightly early
        const delay = Math.min(2147483600, Math.max(25, remaining + 25));
        timeoutId = window.setTimeout(() => {
          if (Date.now() >= targetMs) {
            onChange();
          } else {
            schedule();
          }
        }, delay);
      };
      schedule();
      const onWake = () => {
        if (!document.hidden) {
          if (Date.now() >= targetMs) {
            onChange();
          } else {
            if (timeoutId !== null) window.clearTimeout(timeoutId);
            schedule();
          }
        }
      };
      document.addEventListener('visibilitychange', onWake);
      window.addEventListener('focus', onWake);
      return () => {
        unsub();
        if (timeoutId !== null) window.clearTimeout(timeoutId);
        document.removeEventListener('visibilitychange', onWake);
        window.removeEventListener('focus', onWake);
      };
    },
    [targetMs]
  );

  const midnightTick = useSyncExternalStore(
    subscribeMidnight,
    () => {
      if (!parsed || targetMs === null) return 'none';
      return Date.now() >= targetMs ? 'reached' : 'waiting';
    },
    () => 'none'
  );

  return useMemo(() => {
    void midnightTick;
    return evaluateCountdown({
      birthdayDate: options.birthdayDate,
      birthYear: options.birthYear,
      timeZone: options.timeZone,
      nowMs: Date.now(),
      forceParty: options.forceParty,
    });
  }, [options.birthdayDate, options.birthYear, options.timeZone, options.forceParty, midnightTick]);
}

export type { CardMode };
