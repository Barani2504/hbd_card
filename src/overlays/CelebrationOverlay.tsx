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
import { CELEBRATION_COPY } from '../content/story';
import { Button } from '../ui/Button';
import { GlassPanel } from '../ui/GlassPanel';
import { Pill } from '../ui/Pill';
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
  blowLevel?: number;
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
  blowLevel = 0,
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
    <section className="pointer-events-none flex flex-1 flex-col items-center justify-between gap-3 py-1 text-center">
      <div className="pointer-events-none flex max-w-xl flex-col items-center gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
          {isEarlyPeek && (
            <Pill className="border-[var(--accent-c)]/50 uppercase tracking-wider text-[var(--accent-c)]">
              Early peek
            </Pill>
          )}
          {countdown.hasDate && countdown.isValidDate && (
            <Pill>
              ✦ {countdown.formattedDate}
              {countdown.age !== null ? ` · Born ${birthYear}` : ''}
            </Pill>
          )}
        </div>

        <h2
          tabIndex={-1}
          data-stage-heading
          className="font-display glass-heading pointer-events-auto rounded-3xl px-5 py-2 text-[clamp(1.45rem,4.5vw,2.5rem)] font-bold leading-tight outline-none"
        >
          Happy {countdown.ageOrdinal ? `${countdown.ageOrdinal} ` : ''}Birthday,{' '}
          <span className="gradient-text">{name}</span>!
        </h2>

        {isEarlyPeek && countdown.hasDate && (
          <div className="pointer-events-auto">
            <CountdownHUD
              birthdayDate={birthdayDate}
              birthYear={birthYear}
              timeZone={timeZone}
              forceParty={forceParty}
              compact
              reducedMotion={reducedMotion}
            />
          </div>
        )}
      </div>

      <GlassPanel className="pointer-events-auto max-h-[34dvh] w-full max-w-xl overflow-y-auto p-4 sm:p-5">
        <p aria-live="polite" className="text-xs font-medium text-[var(--fg)] sm:text-sm">
          {flamesLit ? CELEBRATION_COPY.litPrompt : CELEBRATION_COPY.blownPrompt}
        </p>

        {blowStatus === 'listening' && flamesLit && (
          <div className="mt-2 space-y-1.5">
            <p className="text-xs font-semibold text-[var(--accent-d)]">
              {CELEBRATION_COPY.micListening} (blow gently toward your mic!)
            </p>
            <div
              aria-hidden="true"
              className="mx-auto h-1.5 w-44 overflow-hidden rounded-full bg-[var(--surface-track)]"
            >
              <div
                className="h-full rounded-full transition-[width] duration-75"
                style={{
                  width: `${Math.max(8, Math.round(blowLevel * 100))}%`,
                  background: 'linear-gradient(90deg, var(--accent-d), var(--accent-a))',
                }}
              />
            </div>
          </div>
        )}

        {(blowStatus === 'denied' || blowStatus === 'unsupported') && flamesLit && (
          <p className="mt-1 text-xs text-[var(--muted)]">
            {blowStatus === 'denied'
              ? CELEBRATION_COPY.micDenied
              : CELEBRATION_COPY.micUnsupported}
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <Button
            variant="glass"
            iconOnly
            onClick={onBack}
            aria-label="Back to Gift"
            title="Back"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Button>

          {flamesLit ? (
            <Button variant="primary" onClick={onTapBlow}>
              <Wind className="h-4 w-4" aria-hidden="true" />
              Blow Out Candles
            </Button>
          ) : (
            <Button variant="primary" onClick={onContinueToLetter}>
              <MailOpen className="h-4 w-4" aria-hidden="true" />
              Read Birthday Letter
            </Button>
          )}

          {flamesLit && blowStatus !== 'unsupported' && (
            <Button
              variant="glass"
              onClick={onStartMicBlow}
              disabled={blowStatus === 'listening' || blowStatus === 'requesting'}
              title="Use microphone to blow out candles"
            >
              {blowStatus === 'listening' ? (
                <Mic className="h-4 w-4 text-[var(--accent-a)]" aria-hidden="true" />
              ) : (
                <MicOff className="h-4 w-4" aria-hidden="true" />
              )}
              {blowStatus === 'listening' ? 'Listening…' : 'Use Mic'}
            </Button>
          )}

          {!flamesLit && (
            <Button variant="glass" iconOnly onClick={onRelight} aria-label="Relight Candles" title="Relight Candles">
              <Flame className="h-4 w-4 text-[var(--accent-c)]" aria-hidden="true" />
            </Button>
          )}

          <Button
            variant="glass"
            iconOnly
            onClick={onBurstConfetti}
            aria-label="More Confetti"
            title="More Confetti"
          >
            <PartyPopper className="h-4 w-4 text-[var(--accent-c)]" aria-hidden="true" />
          </Button>

          <Button
            variant="glass"
            onClick={onOpenFlowerCrown}
            title="View interactive Flower Crown"
          >
            <Flower2 className="h-4 w-4 text-[var(--accent-a)]" aria-hidden="true" />
            Flower Crown 3D
          </Button>

          {flamesLit && (
            <Button variant="glass" onClick={onContinueToLetter}>
              <MailOpen className="h-4 w-4" aria-hidden="true" />
              Read Birthday Letter
            </Button>
          )}
        </div>
      </GlassPanel>
    </section>
  );
}
