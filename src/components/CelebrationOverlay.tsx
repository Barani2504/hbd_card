import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Flame,
  Flower2,
  MailOpen,
  Mic,
  MicOff,
  PartyPopper,
  Wind,
} from 'lucide-react';
import type { CountdownEvaluation } from '../lib/timer';
import type { BlowStatus } from '../hooks/useBlowDetector';
import { CountdownHUD } from './CountdownHUD';

interface CelebrationOverlayProps {
  name: string;
  birthYear: number;
  birthdayDate: string;
  timeZone: string;
  forceParty: boolean;
  countdown: CountdownEvaluation;
  flamesLit: boolean;
  blowStatus: BlowStatus;
  micLevel: number;
  reducedMotion: boolean;
  onStartMicBlow: () => void;
  onTapBlow: () => void;
  onRelight: () => void;
  onBurstConfetti: () => void;
  onOpenFlowerCrown: () => void;
  onBack: () => void;
  onContinueToLetter: () => void;
}

export function CelebrationOverlay({
  name,
  birthYear,
  birthdayDate,
  timeZone,
  forceParty,
  countdown,
  flamesLit,
  blowStatus,
  micLevel,
  reducedMotion,
  onStartMicBlow,
  onTapBlow,
  onRelight,
  onBurstConfetti,
  onOpenFlowerCrown,
  onBack,
  onContinueToLetter,
}: CelebrationOverlayProps) {
  const isEarlyPeek = countdown.mode === 'countdown' || countdown.isEarlyPeek;

  return (
    <motion.section
      key="celebration-ui"
      initial={reducedMotion ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reducedMotion ? undefined : { opacity: 0, y: -14 }}
      className="pointer-events-none flex flex-1 flex-col items-center justify-between gap-4 py-2 text-center"
    >
      <div className="pointer-events-auto flex max-w-xl flex-col items-center gap-2">
        <div className="flex flex-wrap items-center justify-center gap-2">
          {isEarlyPeek && (
            <span className="glass-pill border-[var(--accent-c)]/50 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[var(--accent-c)]">
              Early peek
            </span>
          )}
          {countdown.hasDate && countdown.isValidDate && (
            <span className="glass-pill px-3.5 py-1 text-xs font-semibold text-[var(--fg)]">
              ✦ {countdown.formattedDate}
              {countdown.age !== null ? ` · Born ${birthYear}` : ''}
            </span>
          )}
        </div>

        <h2 className="glass-heading rounded-3xl px-6 py-2.5 text-2xl font-extrabold leading-tight sm:text-4xl">
          Happy {countdown.ageOrdinal ? `${countdown.ageOrdinal} ` : ''}Birthday,{' '}
          <span className="gradient-text">{name}</span>!
        </h2>

        {isEarlyPeek && countdown.hasDate && (
          <CountdownHUD
            birthdayDate={birthdayDate}
            birthYear={birthYear}
            timeZone={timeZone}
            forceParty={forceParty}
            compact
            reducedMotion={reducedMotion}
          />
        )}
      </div>

      <div className="pointer-events-auto glass-panel w-full max-w-xl p-5 sm:p-6">
        <p aria-live="polite" className="text-sm font-medium text-[var(--fg)] sm:text-base">
          {flamesLit
            ? 'The birthday candles are glowing! Blow into your microphone or tap to blow them out.'
            : 'Candles blown out! Make a silent wish while the confetti flies.'}
        </p>

        {blowStatus === 'listening' && flamesLit && (
          <div className="mx-auto mt-3 max-w-xs">
            <div className="mb-1 flex items-center justify-between text-xs text-[var(--muted)]">
              <span>Listening for breath…</span>
              <span>{Math.round(micLevel * 100)}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-track)]">
              <div
                className="h-full rounded-full transition-all duration-75"
                style={{
                  width: `${Math.max(6, Math.round(micLevel * 100))}%`,
                  background: 'linear-gradient(90deg, var(--accent-d), var(--accent-a))',
                }}
              />
            </div>
          </div>
        )}

        {(blowStatus === 'denied' || blowStatus === 'unsupported') && flamesLit && (
          <p className="mt-2 text-xs text-[var(--muted)]">
            {blowStatus === 'denied'
              ? 'Microphone permission was declined — use the tap button below instead!'
              : 'Microphone blow detection is unavailable here — tap the button below to blow out the candles.'}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          {flamesLit ? (
            <>
              <button
                type="button"
                onClick={onTapBlow}
                className="touch-target inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:scale-[1.03] active:scale-[0.97]"
                style={{
                  background: 'linear-gradient(100deg, var(--accent-a), var(--accent-b))',
                }}
              >
                <Wind className="h-4 w-4" aria-hidden="true" />
                Blow Out Candles
              </button>

              {blowStatus !== 'unsupported' && (
                <button
                  type="button"
                  onClick={onStartMicBlow}
                  disabled={blowStatus === 'listening' || blowStatus === 'requesting'}
                  className="glass-pill touch-target inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[var(--fg)] transition hover:scale-[1.03] disabled:opacity-60"
                >
                  {blowStatus === 'listening' ? (
                    <Mic className="h-4 w-4 text-[var(--accent-a)]" aria-hidden="true" />
                  ) : (
                    <MicOff className="h-4 w-4" aria-hidden="true" />
                  )}
                  {blowStatus === 'listening' ? 'Listening…' : 'Use Mic'}
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={onRelight}
              className="glass-pill touch-target inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[var(--fg)] transition hover:scale-[1.03]"
            >
              <Flame className="h-4 w-4 text-[var(--accent-c)]" aria-hidden="true" />
              Relight Candles
            </button>
          )}

          <button
            type="button"
            onClick={onBurstConfetti}
            className="glass-pill touch-target inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[var(--fg)] transition hover:scale-[1.03]"
          >
            <PartyPopper className="h-4 w-4 text-[var(--accent-c)]" aria-hidden="true" />
            More Confetti
          </button>

          <button
            type="button"
            onClick={onOpenFlowerCrown}
            className="glass-pill touch-target inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[var(--fg)] transition hover:scale-[1.03]"
          >
            <Flower2 className="h-4 w-4 text-[var(--accent-a)]" aria-hidden="true" />
            Flower Crown 3D
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-3 border-t border-[var(--line)] pt-4">
          <button
            type="button"
            onClick={onBack}
            className="glass-pill touch-target inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[var(--fg)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back
          </button>
          <button
            type="button"
            onClick={onContinueToLetter}
            className="touch-target inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:scale-[1.03]"
            style={{
              background: 'linear-gradient(100deg, var(--accent-b), var(--accent-d))',
            }}
          >
            <MailOpen className="h-4 w-4" aria-hidden="true" />
            Read Birthday Letter
          </button>
        </div>
      </div>
    </motion.section>
  );
}
