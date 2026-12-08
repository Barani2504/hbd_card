import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  DoorOpen,
  FastForward,
  Gift,
  Lightbulb,
  Sparkles,
} from 'lucide-react';
import type { StageId } from '../scenes/sceneTypes';
import type { CountdownEvaluation } from '../lib/timer';
import { CountdownHUD } from './CountdownHUD';

interface StoryOverlayProps {
  stage: StageId;
  name: string;
  nickname: string;
  birthdayDate: string;
  birthYear: number;
  timeZone: string;
  forceParty: boolean;
  countdown: CountdownEvaluation;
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
  if (stage === 'hero') {
    const isBirthdayNow = countdown.mode === 'celebration' && !countdown.isEarlyPeek;
    const chipLabel = countdown.hasDate && countdown.isValidDate
      ? countdown.age !== null
        ? `✦ ${countdown.formattedDate} · Turning ${countdown.age}`
        : `✦ ${countdown.formattedDate}`
      : `✦ Interactive 3D Birthday Story`;

    return (
      <motion.section
        key="hero-ui"
        initial={reducedMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reducedMotion ? undefined : { opacity: 0, y: -12 }}
        className="pointer-events-none flex flex-1 flex-col items-center justify-between gap-4 py-2 text-center"
      >
        <div className="pointer-events-none max-w-2xl">
          <span className="glass-pill inline-block px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--fg)]">
            {chipLabel}
          </span>

          <h1 className="mt-3 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl md:text-6xl">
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
          </h1>

          <p className="mx-auto mt-3 max-w-md text-sm text-[var(--muted)] sm:text-base">
            {countdown.mode === 'countdown'
              ? `Drag the 3D scene to explore while we count down — or step right into the story anytime.`
              : `Drag the 3D scene to spin, then step inside the birthday story crafted for ${nickname || name}.`}
          </p>
        </div>

        <div className="pointer-events-none flex w-full max-w-xl flex-col items-center gap-4">
          <div className="pointer-events-auto w-full">
            <CountdownHUD
              birthdayDate={birthdayDate}
              birthYear={birthYear}
              timeZone={timeZone}
              forceParty={forceParty}
              reducedMotion={reducedMotion}
            />
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onStartStory}
              className="touch-target inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:scale-[1.03] active:scale-[0.98]"
              style={{
                background: 'linear-gradient(100deg, var(--accent-a), var(--accent-b))',
              }}
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Begin the Story
            </button>

            <button
              type="button"
              onClick={onSkipToCelebration}
              className="glass-pill touch-target inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[var(--fg)] transition hover:scale-[1.03] active:scale-[0.98]"
            >
              <FastForward className="h-4 w-4" aria-hidden="true" />
              Skip / Explore Party
            </button>
          </div>
        </div>
      </motion.section>
    );
  }

  // Chapters 1-4
  const chapterData: Record<
    'dark-room' | 'empty-room' | 'hallway' | 'gift',
    {
      stepLabel: string;
      lines: string[];
      actionLabel: string;
      actionDone: boolean;
      onAction: () => void;
      icon: typeof Lightbulb;
    }
  > = {
    'dark-room': {
      stepLabel: 'Chapter 1 of 4 · The Dark Room',
      lines: lightsOn
        ? ['There we go! Warm light fills the room.', 'Ready to look around?']
        : ['Hey! Why is it so dark here?', `${name}, can you switch on the lights?`],
      actionLabel: lightsOn ? 'Continue to Room' : 'Switch On the Light',
      actionDone: lightsOn,
      onAction: lightsOn ? onNext : onToggleLights,
      icon: Lightbulb,
    },
    'empty-room': {
      stepLabel: 'Chapter 2 of 4 · The Empty Room',
      lines: doorOpen
        ? ['The door swings open to the hallway…', 'Let’s step outside and take a look.']
        : ['Wait—why is it so empty in here?', 'Let’s open the door and see if anyone is outside.'],
      actionLabel: doorOpen ? 'Step into Hallway' : 'Open the Door',
      actionDone: doorOpen,
      onAction: doorOpen ? onNext : onOpenDoor,
      icon: DoorOpen,
    },
    hallway: {
      stepLabel: 'Chapter 3 of 4 · The Spooky Hallway',
      lines: [
        'Whoa—a friendly ghost is floating in the hallway!',
        'Things feel a little spooky out here. Let’s head back inside!',
      ],
      actionLabel: 'Go Back Inside',
      actionDone: false,
      onAction: onReturnInside,
      icon: DoorOpen,
    },
    gift: {
      stepLabel: 'Chapter 4 of 4 · The Surprise Gift',
      lines: giftUnwrapped
        ? ['A burst of starlight! Something wonderful is waiting…', 'Let’s bring out the birthday cake!']
        : ['Wait—that was unexpected.', 'Look! There is a glowing gift waiting for you. Let’s unwrap it!'],
      actionLabel: giftUnwrapped ? 'Reveal Celebration' : 'Unwrap the Gift',
      actionDone: giftUnwrapped,
      onAction: giftUnwrapped ? onNext : onUnwrapGift,
      icon: Gift,
    },
  };

  if (
    stage !== 'dark-room' &&
    stage !== 'empty-room' &&
    stage !== 'hallway' &&
    stage !== 'gift'
  ) {
    return null;
  }

  const current = chapterData[stage];
  const ActionIcon = current.icon;

  return (
    <motion.section
      key={stage}
      initial={reducedMotion ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reducedMotion ? undefined : { opacity: 0, y: -14 }}
      className="pointer-events-none flex flex-1 flex-col items-center justify-between gap-4 py-2"
    >
      <div className="pointer-events-auto flex w-full max-w-xl items-center justify-between gap-2">
        <span className="glass-pill px-3.5 py-1.5 text-xs font-semibold text-[var(--fg)]">
          {current.stepLabel}
        </span>
        {countdown.mode === 'countdown' && (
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

      <div className="pointer-events-auto glass-panel w-full max-w-lg p-5 text-center sm:p-6">
        <div aria-live="polite" className="space-y-1.5">
          {current.lines.map((line, i) => (
            <p
              key={i}
              className={
                i === 0
                  ? 'text-base font-bold text-[var(--fg)] sm:text-lg'
                  : 'text-sm text-[var(--muted)] sm:text-base'
              }
            >
              {line}
            </p>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="glass-pill touch-target inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[var(--fg)] transition hover:scale-[1.03]"
            aria-label="Previous chapter"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back
          </button>

          <button
            type="button"
            onClick={current.onAction}
            className="touch-target inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:scale-[1.03] active:scale-[0.98]"
            style={{
              background: 'linear-gradient(100deg, var(--accent-a), var(--accent-b))',
            }}
          >
            <ActionIcon className="h-4 w-4" aria-hidden="true" />
            {current.actionLabel}
          </button>

          <button
            type="button"
            onClick={onNext}
            className="glass-pill touch-target inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[var(--fg)] transition hover:scale-[1.03]"
            aria-label="Next chapter"
          >
            Next
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onSkipToCelebration}
            className="touch-target px-3 py-2 text-xs font-semibold text-[var(--muted)] underline-offset-4 hover:text-[var(--fg)] hover:underline"
          >
            Skip
          </button>
        </div>
      </div>
    </motion.section>
  );
}
