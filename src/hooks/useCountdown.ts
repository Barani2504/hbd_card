import { useEffect, useMemo, useState } from 'react';
import { evaluateCountdown, type CountdownEvaluation } from '../lib/timer';

export function useCountdown(options: {
  birthdayDate: string;
  birthYear: number;
  timeZone: string;
  forceParty?: boolean;
}): CountdownEvaluation {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const sync = () => setNowMs(Date.now());
    sync();

    // Only tick periodically when a date is provided
    if (!options.birthdayDate.trim()) return;

    const timer = window.setInterval(sync, 250);
    const onVisibility = () => {
      if (!document.hidden) sync();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', sync);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', sync);
    };
  }, [options.birthdayDate]);

  return useMemo(
    () =>
      evaluateCountdown({
        birthdayDate: options.birthdayDate,
        birthYear: options.birthYear,
        timeZone: options.timeZone,
        nowMs,
        forceParty: options.forceParty,
      }),
    [options.birthdayDate, options.birthYear, options.timeZone, options.forceParty, nowMs]
  );
}
