import {
  Component,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import { resolveRuntimeConfig } from './config/card.config';
import { useCoarseCardMode } from './hooks/useCountdown';
import { useTheme } from './hooks/useTheme';
import { useAudioEngine } from './hooks/useAudioEngine';
import { useBlowDetector } from './hooks/useBlowDetector';
import {
  triggerHaptic,
  usePageVisible,
  useReducedMotion,
  useWebGLSupport,
} from './hooks/useWebGLSupport';
import { STAGE_ORDER, type StageId } from './scenes/sceneTypes';
import { LoaderGate } from './components/LoaderGate';
import { StoryOverlay } from './components/StoryOverlay';
import { CelebrationOverlay } from './components/CelebrationOverlay';
import { LetterOverlay } from './components/LetterOverlay';
import { FinaleOverlay } from './components/FinaleOverlay';
import { FlowerCrownModal } from './components/FlowerCrownModal';
import { Fallback2D } from './components/Fallback2D';

const LazyBirthdayCanvas = lazy(() => import('./scenes/BirthdayCanvas'));

const STAGE_LABELS: Record<StageId, string> = {
  hero: 'Welcome Hero Stage',
  'dark-room': 'Chapter 1: The Dark Room',
  'empty-room': 'Chapter 2: The Empty Room',
  hallway: 'Chapter 3: The Spooky Hallway',
  gift: 'Chapter 4: The Surprise Gift',
  celebration: 'Birthday Celebration and Candles',
  letter: 'Birthday Letter',
  finale: 'Make a Wish Finale',
};

class CanvasErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export default function App() {
  const [{ config, queryPreview, hashPreview: initialHashPreview }] = useState(() =>
    resolveRuntimeConfig(
      typeof window !== 'undefined' ? window.location.search : '',
      typeof window !== 'undefined' ? window.location.hash : ''
    )
  );

  const [hashForce, setHashForce] = useState(initialHashPreview);
  const [stage, setStage] = useState<StageId>(() =>
    queryPreview || initialHashPreview ? 'celebration' : 'hero'
  );

  useEffect(() => {
    const onHash = () => {
      const nextHashParty = window.location.hash === '#party';
      setHashForce((prev) => {
        if (prev && !nextHashParty && !queryPreview) {
          setStage('hero');
        } else if (!prev && nextHashParty) {
          setStage('celebration');
        }
        return nextHashParty;
      });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [queryPreview]);

  const effectiveForceParty = queryPreview || hashForce;

  const countdown = useCoarseCardMode({
    birthdayDate: config.birthdayDate,
    birthYear: config.birthYear,
    timeZone: config.timezone,
    forceParty: effectiveForceParty,
  });

  const { resolvedTheme, toggleTheme } = useTheme(config.theme);
  const reducedMotion = useReducedMotion();
  const pageVisible = usePageVisible();
  const { supported: webglSupported, quality } = useWebGLSupport();
  const audio = useAudioEngine();

  const [gatePassed, setGatePassed] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [assetsReady, setAssetsReady] = useState(false);
  const [webglLost, setWebglLost] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const [lightsOn, setLightsOn] = useState(false);
  const [doorOpen, setDoorOpen] = useState(false);
  const [giftUnwrapped, setGiftUnwrapped] = useState(false);
  const [flamesLit, setFlamesLit] = useState(true);
  const flamesLitRef = useRef(flamesLit);
  flamesLitRef.current = flamesLit;
  const [burstSignal, setBurstSignal] = useState(0);
  const [flowerCrownOpen, setFlowerCrownOpen] = useState(false);
  const [childModalOpen, setChildModalOpen] = useState(false);
  const [midnightToast, setMidnightToast] = useState(false);

  const fireConfetti = useCallback(() => {
    setBurstSignal((s) => s + 1);
    audio.playSfx('confetti');
    triggerHaptic([20, 40, 20]);
    if (!reducedMotion) {
      void confetti({
        particleCount: 70,
        spread: 75,
        origin: { y: 0.62 },
        colors: ['#ff4fa3', '#7c5cff', '#ffd36e', '#55d8ff', '#8dff9f'],
      });
    }
  }, [audio, reducedMotion]);

  const handleBlowOut = useCallback(() => {
    if (!flamesLitRef.current) return;
    flamesLitRef.current = false;
    setFlamesLit(false);
    audio.playSfx('blow');
    window.setTimeout(() => fireConfetti(), 220);
  }, [audio, fireConfetti]);

  const blowDetector = useBlowDetector(handleBlowOut, audio.setDucking);
  const { stopListening: stopMicListening } = blowDetector;

  // Stop listening on stage change away from celebration
  useEffect(() => {
    if (stage !== 'celebration') {
      stopMicListening();
    }
  }, [stage, stopMicListening]);

  // Sync ambient music mood + hallway spooky SFX with active stage
  useEffect(() => {
    if (!gatePassed) return;
    if (stage === 'hallway') {
      audio.setAmbientMood('spooky');
      audio.playSfx('spooky');
    } else if (stage === 'celebration' || stage === 'finale') {
      audio.setAmbientMood('party');
    } else {
      audio.setAmbientMood('calm');
    }
  }, [gatePassed, stage, audio]);

  // Midnight rollover: auto-navigate only on Loader or Hero; otherwise show non-blocking toast
  const [prevMode, setPrevMode] = useState(countdown.mode);
  useEffect(() => {
    if (prevMode === 'countdown' && countdown.mode === 'celebration') {
      if (!gatePassed || stage === 'hero') {
        setStage('celebration');
        setFlamesLit(true);
        if (gatePassed) fireConfetti();
      } else {
        setMidnightToast(true);
        audio.playSfx('chime');
      }
    }
    setPrevMode(countdown.mode);
  }, [countdown.mode, prevMode, gatePassed, stage, fireConfetti, audio]);

  const handleProgress = useCallback((percent: number, active: boolean) => {
    setLoadProgress((prev) => Math.max(prev, percent));
    if (!active && percent >= 100) {
      setAssetsReady(true);
    }
  }, []);

  // Fallback readiness if WebGL fails or an individual GLB errors out while Suspense settles
  useEffect(() => {
    if (!webglSupported || webglLost) {
      setAssetsReady(true);
      return;
    }
    const maxWait = window.setTimeout(() => setAssetsReady(true), 5000);
    return () => window.clearTimeout(maxWait);
  }, [webglSupported, webglLost]);

  const handleBegin = useCallback(
    async (startMuted: boolean) => {
      await audio.unlock(startMuted);
      setGatePassed(true);
      triggerHaptic(12);
      if (stage === 'celebration') {
        fireConfetti();
      }
    },
    [audio, stage, fireConfetti]
  );

  const goToStage = useCallback((next: StageId) => {
    setStage(next);
    triggerHaptic(10);
  }, []);

  const goNext = useCallback(() => {
    const idx = STAGE_ORDER.indexOf(stage);
    if (idx >= 0 && idx < STAGE_ORDER.length - 1) {
      const next = STAGE_ORDER[idx + 1];
      setStage(next);
      if (next === 'celebration') {
        setFlamesLit(true);
        fireConfetti();
      }
    }
  }, [stage, fireConfetti]);

  const goBack = useCallback(() => {
    const idx = STAGE_ORDER.indexOf(stage);
    if (idx > 0) {
      setStage(STAGE_ORDER[idx - 1]);
    }
  }, [stage]);

  // Keyboard navigation (disabled when any modal is open or inside scrollable/input areas)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!gatePassed || flowerCrownOpen || childModalOpen) return;
      if (document.querySelector('[role="dialog"]')) return;
      const target = e.target as HTMLElement | null;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.closest?.('[data-scroll-area="true"]')
      ) {
        return;
      }
      if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goBack();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gatePassed, flowerCrownOpen, childModalOpen, goNext, goBack]);

  // Focus active stage heading on stage transition after gate is passed
  useEffect(() => {
    if (!gatePassed || flowerCrownOpen || childModalOpen) return;
    const raf = requestAnimationFrame(() => {
      const heading = document.querySelector<HTMLElement>('[data-stage-heading]');
      heading?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(raf);
  }, [stage, gatePassed, flowerCrownOpen, childModalOpen]);

  const handleToggleLights = useCallback(() => {
    setLightsOn(true);
    audio.playSfx('switch');
    triggerHaptic(18);
  }, [audio]);

  const handleOpenDoor = useCallback(() => {
    setDoorOpen(true);
    audio.playSfx('door');
    triggerHaptic(18);
  }, [audio]);

  const handleReturnInside = useCallback(() => {
    audio.playSfx('door');
    triggerHaptic(18);
    goToStage('gift');
  }, [audio, goToStage]);

  const handleUnwrapGift = useCallback(() => {
    setGiftUnwrapped(true);
    audio.playSfx('gift');
    triggerHaptic([20, 30, 25]);
  }, [audio]);

  const handleReplay = useCallback(() => {
    setLightsOn(false);
    setDoorOpen(false);
    setGiftUnwrapped(false);
    setFlamesLit(true);
    blowDetector.reset();
    goToStage('hero');
  }, [blowDetector, goToStage]);

  const stageTitle = useMemo(() => {
    if (countdown.age) return `Happy ${countdown.ageOrdinal} Birthday, ${config.name}`;
    return `Happy Birthday, ${config.name}`;
  }, [countdown.age, countdown.ageOrdinal, config.name]);

  useEffect(() => {
    document.title = stageTitle;
  }, [stageTitle]);

  const fallback2d = (
    <Fallback2D
      stage={stage}
      lightsOn={lightsOn}
      doorOpen={doorOpen}
      giftUnwrapped={giftUnwrapped}
      flamesLit={flamesLit}
    />
  );

  return (
    <div ref={rootRef} className="relative flex min-h-[100dvh] flex-col overflow-x-hidden">
      {/* Dreamy Aurora Background */}
      <div aria-hidden="true">
        <div className="aurora-blob aurora-blob-1" />
        <div className="aurora-blob aurora-blob-2" />
        <div className="aurora-blob aurora-blob-3" />
      </div>

      {/* 3D WebGL Canvas (mounted behind LoaderGate so useProgress tracks real GLB loading) */}
      {webglSupported && !webglLost ? (
        <CanvasErrorBoundary fallback={fallback2d}>
          <Suspense fallback={fallback2d}>
            <LazyBirthdayCanvas
              stage={stage}
              isDark={resolvedTheme === 'dark'}
              lightsOn={lightsOn}
              doorOpen={doorOpen}
              giftUnwrapped={giftUnwrapped}
              flamesLit={flamesLit}
              burstSignal={burstSignal}
              photoUrl={config.photoUrl}
              reducedMotion={reducedMotion}
              visible={pageVisible}
              quality={quality}
              eventSourceRef={rootRef}
              onContextLostFallback={() => setWebglLost(true)}
              onToggleLights={handleToggleLights}
              onOpenDoor={handleOpenDoor}
              onReturnInside={handleReturnInside}
              onUnwrapGift={handleUnwrapGift}
              onBlowTap={handleBlowOut}
              onProgress={handleProgress}
            />
          </Suspense>
        </CanvasErrorBoundary>
      ) : (
        fallback2d
      )}

      {/* Persistent Top Controls */}
      <header className="pointer-events-none relative z-20 flex items-center justify-between gap-3 px-4 pt-3 sm:px-6 sm:pt-5">
        <button
          type="button"
          onClick={() => goToStage('hero')}
          className="glass-pill touch-target pointer-events-auto px-4 py-2 text-xs font-bold tracking-wide text-[var(--fg)] transition hover:scale-[1.03]"
        >
          ✦ {config.name}
        </button>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={audio.toggleMute}
            aria-label={audio.muted ? 'Unmute audio' : 'Mute audio'}
            aria-pressed={!audio.muted}
            className="glass-pill touch-target inline-flex items-center justify-center p-2.5 text-[var(--fg)] transition hover:scale-105"
          >
            {audio.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="glass-pill touch-target inline-flex items-center justify-center p-2.5 text-[var(--fg)] transition hover:scale-105"
          >
            {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main Stage UI */}
      <main className="pointer-events-none relative z-10 flex flex-1 flex-col justify-between px-4 pb-5 pt-2 sm:px-6 sm:pb-7">
        <AnimatePresence mode="wait">
          <motion.div
            key={stage}
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-none flex flex-1 flex-col"
          >
            {(stage === 'hero' ||
              stage === 'dark-room' ||
              stage === 'empty-room' ||
              stage === 'hallway' ||
              stage === 'gift') && (
              <StoryOverlay
                stage={stage}
                name={config.name}
                nickname={config.nickname}
                birthdayDate={config.birthdayDate}
                birthYear={config.birthYear}
                timeZone={config.timezone}
                forceParty={effectiveForceParty}
                countdown={countdown}
                lightsOn={lightsOn}
                doorOpen={doorOpen}
                giftUnwrapped={giftUnwrapped}
                reducedMotion={reducedMotion}
                onStartStory={() => {
                  audio.playSfx('chime');
                  goToStage('dark-room');
                }}
                onSkipToCelebration={() => {
                  setFlamesLit(true);
                  goToStage('celebration');
                  fireConfetti();
                }}
                onNext={goNext}
                onBack={goBack}
                onToggleLights={handleToggleLights}
                onOpenDoor={handleOpenDoor}
                onReturnInside={handleReturnInside}
                onUnwrapGift={handleUnwrapGift}
              />
            )}

            {stage === 'celebration' && (
              <CelebrationOverlay
                name={config.name}
                birthYear={config.birthYear}
                birthdayDate={config.birthdayDate}
                timeZone={config.timezone}
                forceParty={effectiveForceParty}
                countdown={countdown}
                flamesLit={flamesLit}
                blowStatus={blowDetector.status}
                micLevel={blowDetector.level}
                reducedMotion={reducedMotion}
                onStartMicBlow={blowDetector.startListening}
                onTapBlow={handleBlowOut}
                onRelight={() => {
                  setFlamesLit(true);
                  blowDetector.reset();
                  audio.playSfx('chime');
                }}
                onBurstConfetti={fireConfetti}
                onOpenFlowerCrown={() => setFlowerCrownOpen(true)}
                onBack={goBack}
                onContinueToLetter={() => goToStage('letter')}
              />
            )}

            {stage === 'letter' && (
              <LetterOverlay
                name={config.name}
                nickname={config.nickname}
                senderName={config.senderName}
                message={config.message}
                scrollMessage={config.scrollMessage}
                photoUrl={config.photoUrl}
                webglActive={webglSupported && !webglLost}
                onBack={goBack}
                onNext={() => goToStage('finale')}
              />
            )}

            {stage === 'finale' && (
              <FinaleOverlay
                name={config.name}
                countdown={countdown}
                onMakeWish={() => {
                  setFlamesLit(true);
                  fireConfetti();
                }}
                onReplay={handleReplay}
                onOpenFlowerCrown={() => setFlowerCrownOpen(true)}
                onModalChange={setChildModalOpen}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Global polite live region announcing stage transitions */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {gatePassed ? STAGE_LABELS[stage] : ''}
      </div>

      {/* Non-blocking Midnight Rollover Toast */}
      {midnightToast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-auto glass-panel fixed bottom-5 right-5 z-40 flex items-center gap-3 px-4 py-3 text-sm shadow-xl"
        >
          <span className="font-semibold text-[var(--fg)]">It&apos;s time! Celebrate now</span>
          <button
            type="button"
            onClick={() => {
              setMidnightToast(false);
              setFlamesLit(true);
              goToStage('celebration');
              fireConfetti();
            }}
            className="touch-target rounded-full px-3.5 py-1.5 text-xs font-semibold text-white"
            style={{ background: 'linear-gradient(100deg, var(--accent-a), var(--accent-b))' }}
          >
            Celebrate
          </button>
          <button
            type="button"
            onClick={() => setMidnightToast(false)}
            aria-label="Dismiss midnight notification"
            className="glass-pill touch-target px-2.5 py-1 text-xs font-semibold text-[var(--muted)]"
          >
            Later
          </button>
        </div>
      )}

      {/* Loader & Gesture Audio Gate */}
      <AnimatePresence>
        {!gatePassed && (
          <LoaderGate
            name={config.name}
            progress={loadProgress}
            assetsReady={assetsReady}
            webglSupported={webglSupported}
            onBegin={handleBegin}
          />
        )}
      </AnimatePresence>

      {/* Sketchfab Flower Crown Interactive Embed */}
      <FlowerCrownModal open={flowerCrownOpen} onClose={() => setFlowerCrownOpen(false)} />
    </div>
  );
}
