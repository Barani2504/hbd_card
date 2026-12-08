import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ChevronDown,
  DoorOpen,
  FastForward,
  Gift,
  Lightbulb,
  Lock,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import type { StageId } from '../scenes/sceneTypes';
import type { CountdownEvaluation } from '../lib/timer';
import { CHAPTER_CONTENT } from '../content/story';
import { formatMessageTemplate } from '../config/card.config';
import { Button } from '../ui/Button';
import { GlassPanel } from '../ui/GlassPanel';
import { Pill } from '../ui/Pill';
import { CountdownHUD } from './CountdownHUD';

function WordReveal({
  lines,
  reducedMotion,
}: {
  lines: string[];
  reducedMotion: boolean;
}) {
  const joined = lines.join(' \n ');
  const allTokens = joined.split(' ');
  const [visibleCount, setVisibleCount] = useState(
    reducedMotion ? allTokens.length : 1
  );

  useEffect(() => {
    if (reducedMotion) {
      setVisibleCount(allTokens.length);
      return;
    }
    setVisibleCount(1);
    const id = window.setInterval(() => {
      setVisibleCount((c) => {
        if (c >= allTokens.length) {
          window.clearInterval(id);
          return c;
        }
        return c + 1;
      });
    }, 55);
    return () => window.clearInterval(id);
  }, [joined, allTokens.length, reducedMotion]);

  const revealAll = () => setVisibleCount(allTokens.length);

  let idxCounter = 0;
  return (
    <div
      aria-live="polite"
      onClick={revealAll}
      className="min-h-[3.25rem] cursor-pointer space-y-1"
      title={visibleCount < allTokens.length ? 'Tap to reveal full caption' : undefined}
    >
      {lines.map((line, lineIdx) => {
        const words = line.split(' ');
        return (
          <p
            key={lineIdx}
            className={
              lineIdx === 0
                ? 'text-sm font-bold text-[var(--fg)] sm:text-base'
                : 'text-xs text-[var(--muted)] sm:text-sm'
            }
          >
            {words.map((w, wIdx) => {
              const myIdx = idxCounter++;
              const shown = myIdx < visibleCount;
              return (
                <span
                  key={wIdx}
                  className={`inline-block transition-opacity duration-150 ${
                    shown ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  {w}
                  {wIdx < words.length - 1 ? '\u00A0' : ''}
                </span>
              );
            })}
          </p>
        );
      })}
    </div>
  );
}

interface StoryOverlayProps {
  stage: StageId;
  name: string;
  nickname: string;
  birthdayDate: string;
  birthYear: number;
  timeZone: string;
  forceParty: boolean;
  countdown: CountdownEvaluation;
  timerLocked?: boolean;
  lightsOn: boolean;
  doorOpen: boolean;
  giftUnwrapped: boolean;
  reducedMotion: boolean;
  onStartStory: () => void;
  onSkipToCelebration: () => void;
  onNext: () => void;
  onBack: () => void;
  onToggleLights: () => void;
  onOpenDoor: () => void;
  onReturnInside: () => void;
  onUnwrapGift: () => void;
}

export function StoryOverlay({
  stage,
  name,
  nickname,
  birthdayDate,
  birthYear,
  timeZone,
  forceParty,
  countdown,
  timerLocked,
  lightsOn,
  doorOpen,
  giftUnwrapped,
  reducedMotion,
  onStartStory,
  onSkipToCelebration,
  onNext,
  onBack,
  onToggleLights,
  onOpenDoor,
  onReturnInside,
  onUnwrapGift,
}: StoryOverlayProps) {
  const [captionOpen, setCaptionOpen] = useState(true);

  if (stage === 'hero') {
    const showCountdown = countdown.mode === 'countdown';
    const isLocked = timerLocked ?? showCountdown;
    const isBirthdayNow = countdown.mode === 'celebration';
    const chipLabel =
      countdown.hasDate && countdown.isValidDate
        ? countdown.age !== null
          ? `✦ ${countdown.formattedDate} · Turning ${countdown.age}`
          : `✦ ${countdown.formattedDate}`
        : `✦ Interactive 3D Birthday Story`;

    return (
      <section className="pointer-events-none flex flex-1 flex-col items-center justify-between gap-3 py-1 text-center">
        <div className="pointer-events-none max-w-2xl">
          <Pill>{chipLabel}</Pill>

          <motion.h1
            tabIndex={-1}
            data-stage-heading
            initial={reducedMotion ? false : { opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.4 }}
            className="font-display mt-2.5 text-[clamp(2rem,6vw,3.75rem)] font-bold leading-[1.06] tracking-tight outline-none"
          >
            {isBirthdayNow ? (
              <>
                Happy {countdown.ageOrdinal ? `${countdown.ageOrdinal} ` : ''}Birthday,{' '}
                <span className="gradient-text">{name}</span>!
              </>
            ) : (
              <>
                A little magic for <span className="gradient-text">{name}</span>
              </>
            )}
          </motion.h1>

          <p className="mx-auto mt-2 max-w-md text-xs text-[var(--muted)] sm:text-sm">
            {isLocked
              ? `Your birthday surprise unlocks at 12:00 AM IST on ${countdown.formattedDate ?? '12-12-2026'}. Drag the 3D scene while you wait!`
              : `Drag the 3D scene to spin, then step inside the story crafted for ${nickname || name}.`}
          </p>
        </div>

        <div className="pointer-events-none flex w-full max-w-xl flex-col items-center gap-3">
          {showCountdown && (
            <div className="pointer-events-auto w-full">
              <CountdownHUD
                birthdayDate={birthdayDate}
                birthYear={birthYear}
                timeZone={timeZone}
                forceParty={forceParty}
                reducedMotion={reducedMotion}
              />
            </div>
          )}

          {isLocked ? (
            <Pill className="pointer-events-auto inline-flex items-center gap-1.5 text-xs text-[var(--muted)]">
              <Lock className="h-3.5 w-3.5 text-[var(--accent-a)]" aria-hidden="true" />
              Card unlocks automatically when timer reaches 00:00:00
            </Pill>
          ) : (
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5">
              <Button variant="primary" onClick={onStartStory}>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Begin the Story
              </Button>

              <Button
                variant="glass"
                onClick={onSkipToCelebration}
                title="Skip straight to the birthday cake"
              >
                <FastForward className="h-4 w-4" aria-hidden="true" />
                Skip / Explore Party
              </Button>
            </div>
          )}
        </div>
      </section>
    );
  }

  if (
    stage !== 'dark-room' &&
    stage !== 'empty-room' &&
    stage !== 'hallway' &&
    stage !== 'gift'
  ) {
    return null;
  }

  const content = CHAPTER_CONTENT[stage];
  const isDone =
    (stage === 'dark-room' && lightsOn) ||
    (stage === 'empty-room' && doorOpen) ||
    (stage === 'gift' && giftUnwrapped);

  const lines = (isDone && content.linesAfter ? content.linesAfter : content.linesBefore).map(
    (line) => formatMessageTemplate(line, name)
  );
  const actionLabel =
    isDone && content.actionLabelAfter ? content.actionLabelAfter : content.actionLabelBefore;

  const handlePrimary = () => {
    if (stage === 'dark-room') {
      if (lightsOn) onNext();
      else onToggleLights();
    } else if (stage === 'empty-room') {
      if (doorOpen) onNext();
      else onOpenDoor();
    } else if (stage === 'hallway') {
      onReturnInside();
    } else if (stage === 'gift') {
      if (giftUnwrapped) onNext();
      else onUnwrapGift();
    }
  };

  const ActionIcon =
    stage === 'dark-room' ? Lightbulb : stage === 'gift' ? Gift : DoorOpen;

  return (
    <section className="pointer-events-none flex flex-1 flex-col items-center justify-between gap-2 py-1">
      <div className="pointer-events-none flex w-full max-w-xl items-center justify-between gap-2">
        <span
          tabIndex={-1}
          data-stage-heading
          className="glass-pill pointer-events-auto px-3.5 py-1.5 text-xs font-semibold text-[var(--fg)] outline-none"
        >
          {content.stepLabel}
        </span>
        {countdown.mode === 'countdown' && (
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

      {/* Compact Bottom Action Dock with collapsible caption so 3D room stays unobstructed */}
      <GlassPanel className="pointer-events-auto w-full max-w-xl px-3.5 py-2.5 text-center sm:px-4 sm:py-3">
        {captionOpen && (
          <div className="mb-2 border-b border-[var(--line)] pb-1.5">
            <WordReveal lines={lines} reducedMotion={reducedMotion} />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button
            variant="glass"
            iconOnly
            onClick={onBack}
            aria-label="Previous chapter"
            title="Back"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Button>

          <Button variant="primary" onClick={handlePrimary} className="px-4 py-1.5 text-xs sm:text-sm">
            <ActionIcon className="h-4 w-4" aria-hidden="true" />
            {actionLabel}
          </Button>

          <Button
            variant="glass"
            iconOnly
            onClick={onSkipToCelebration}
            aria-label="Skip story to celebration"
            title="Skip to Celebration"
          >
            <FastForward className="h-4 w-4" aria-hidden="true" />
          </Button>

          <Button
            variant="ghost"
            iconOnly
            onClick={() => setCaptionOpen((o) => !o)}
            aria-expanded={captionOpen}
            aria-label={captionOpen ? 'Minimize story caption' : 'Show story caption'}
            title={captionOpen ? 'Hide prompt' : 'Show prompt'}
          >
            {captionOpen ? (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            ) : (
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
            )}
          </Button>
        </div>
      </GlassPanel>
    </section>
  );
}
