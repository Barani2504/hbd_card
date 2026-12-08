import { AnimatePresence, motion } from 'framer-motion';
import { pad2 } from '../lib/timer';
import { useCountdown } from '../hooks/useCountdown';
import { GlassPanel } from '../ui/GlassPanel';

function AnimatedDigit({
  value,
  label,
  pulse = false,
  reducedMotion,
}: {
  value: string;
  label: string;
  pulse?: boolean;
  reducedMotion: boolean;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--line)] bg-[var(--surface-subtle)] px-2 py-2.5 sm:px-3 sm:py-3.5">
      <div className="relative h-9 overflow-hidden sm:h-11">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            initial={reducedMotion ? false : { y: 14, opacity: 0, scale: pulse ? 1.12 : 1 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={reducedMotion ? undefined : { y: -14, opacity: 0 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
            className="tabular-nums block text-2xl font-extrabold leading-9 sm:text-4xl sm:leading-11 gradient-text"
          >
            {value}
          </motion.span>
        </AnimatePresence>
      </div>
      <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--muted)] sm:text-xs">
        {label}
      </span>
    </div>
  );
}

export function CountdownHUD({
  birthdayDate,
  birthYear,
  timeZone,
  forceParty = false,
  compact = false,
  reducedMotion = false,
}: {
  birthdayDate: string;
  birthYear: number;
  timeZone: string;
  forceParty?: boolean;
  compact?: boolean;
  reducedMotion?: boolean;
}) {
  const countdown = useCountdown({
    birthdayDate,
    birthYear,
    timeZone,
    forceParty,
  });

  if (!countdown.hasDate || !countdown.isValidDate) {
    if (import.meta.env.DEV) {
      return (
        <p className="glass-pill mx-auto inline-block px-3.5 py-1.5 text-xs text-[var(--muted)]">
          Set <code>birthdayDate</code> to enable the countdown.
        </p>
      );
    }
    return null;
  }

  if (countdown.mode === 'celebration' && !countdown.isEarlyPeek) {
    return null;
  }

  if (compact) {
    return (
      <div
        className="glass-pill inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 text-xs font-semibold"
        role="timer"
        aria-live="off"
        aria-label={`Countdown: ${countdown.days} days, ${countdown.hours} hours, ${countdown.minutes} minutes, ${countdown.seconds} seconds`}
      >
        <span className="text-[var(--muted)]">Party in</span>
        <span className="tabular-nums gradient-text font-extrabold">
          {pad2(countdown.days)}d : {pad2(countdown.hours)}h : {pad2(countdown.minutes)}m :{' '}
          {pad2(countdown.seconds)}s
        </span>
      </div>
    );
  }

  const sleepText =
    countdown.sleepsToGo === 1
      ? 'Just 1 more sleep…'
      : `${countdown.sleepsToGo} more sleeps to go`;

  return (
    <div className="mx-auto w-full max-w-lg">
      <GlassPanel
        className="p-3.5 sm:p-4"
        role="timer"
        aria-live="off"
        aria-label={`Countdown to birthday: ${countdown.days} days, ${countdown.hours} hours, ${countdown.minutes} minutes, ${countdown.seconds} seconds`}
      >
        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          <AnimatedDigit value={pad2(countdown.days)} label="Days" reducedMotion={reducedMotion} />
          <AnimatedDigit value={pad2(countdown.hours)} label="Hours" reducedMotion={reducedMotion} />
          <AnimatedDigit value={pad2(countdown.minutes)} label="Mins" reducedMotion={reducedMotion} />
          <AnimatedDigit
            value={pad2(countdown.seconds)}
            label="Secs"
            pulse
            reducedMotion={reducedMotion}
          />
        </div>
        <p className="mt-2.5 text-center text-xs font-medium text-[var(--muted)] sm:text-sm" aria-live="polite">
          {sleepText}
          {countdown.formattedDate ? ` · ${countdown.formattedDate}` : ''}
        </p>
        {countdown.isBelated && countdown.belatedFromDate && (
          <p className="mt-1 text-center text-[11px] font-semibold text-[var(--accent-c)]">
            Belated wishes from {countdown.belatedFromDate} — counting down to the next celebration!
          </p>
        )}
      </GlassPanel>
    </div>
  );
}
