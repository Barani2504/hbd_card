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
import { Compass, Moon, Sun, Volume2, VolumeX, WifiOff } from 'lucide-react';
import {
  baseCardConfig,
  fetchRuntimeCardConfigJson,
  mergeCardConfig,
  resolveRuntimeConfig,
  type CardConfig,
} from './config/card.config';
import { useCoarseCardMode } from './hooks/useCountdown';
import { useTheme } from './hooks/useTheme';
import { useAudioEngine } from './hooks/useAudioEngine';
import { useBlowDetector } from './hooks/useBlowDetector';
import { useReducedMotion } from './hooks/useReducedMotion';
import { usePageVisible } from './hooks/usePageVisible';
import { useQuality } from './hooks/useQuality';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { triggerHaptic } from './lib/haptics';
import { useStoryStore } from './store/useStoryStore';
import { STAGE_LABELS } from './content/story';
import type { StageId } from './scenes/sceneTypes';
import { Stepper } from './ui/Stepper';
import { Button } from './ui/Button';
import { LoaderGate } from './overlays/LoaderGate';
import { StoryOverlay } from './overlays/StoryOverlay';
import { CelebrationOverlay } from './overlays/CelebrationOverlay';
import { LetterOverlay } from './overlays/LetterOverlay';
import { FinaleOverlay } from './overlays/FinaleOverlay';
import { FlowerCrownModal } from './overlays/FlowerCrownModal';
import { Fallback2D } from './overlays/Fallback2D';

const LazyBirthdayCanvas = lazy(() => import('./scenes/BirthdayCanvas'));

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
  const initialResolved = useMemo(
    () =>
      resolveRuntimeConfig(
        typeof window !== 'undefined' ? window.location.search : '',
        typeof window !== 'undefined' ? window.location.hash : ''
      ),
    []
  );

  const [config, setConfig] = useState<CardConfig>(initialResolved.config);
  const queryPreview = initialResolved.queryPreview;
  const [hashForce, setHashForce] = useState(initialResolved.hashPreview);

  const stage = useStoryStore((s) => s.stage);
  const completedChapters = useStoryStore((s) => s.completedChapters);
  const lightsOn = useStoryStore((s) => s.lightsOn);
  const doorOpen = useStoryStore((s) => s.doorOpen);
  const giftUnwrapped = useStoryStore((s) => s.giftUnwrapped);
  const flamesLit = useStoryStore((s) => s.flamesLit);
  const wishCount = useStoryStore((s) => s.wishCount);
  const gatePassed = useStoryStore((s) => s.gatePassed);
  const loadProgress = useStoryStore((s) => s.loadProgress);
  const assetsReady = useStoryStore((s) => s.assetsReady);
  const webglLost = useStoryStore((s) => s.webglLost);
  const flowerCrownOpen = useStoryStore((s) => s.flowerCrownOpen);
  const creditsOpen = useStoryStore((s) => s.creditsOpen);
  const midnightToast = useStoryStore((s) => s.midnightToast);
  const flashSignal = useStoryStore((s) => s.flashSignal);

  const dispatch = useStoryStore((s) => s.dispatch);
  const goToStage = useStoryStore((s) => s.goToStage);
  const nextStage = useStoryStore((s) => s.nextStage);
  const prevStage = useStoryStore((s) => s.prevStage);
  const initStage = useStoryStore((s) => s.initStage);

  const rootRef = useRef<HTMLDivElement>(null);
  const flamesLitRef = useRef(flamesLit);
  flamesLitRef.current = flamesLit;

  // Set initial stage when ?preview=1 or #party is present
  const initializedStageRef = useRef(false);
  if (!initializedStageRef.current) {
    initializedStageRef.current = true;
    if (queryPreview || initialResolved.hashPreview) {
      initStage('celebration');
    }
  }

  // Load runtime public/card.config.json override without requiring rebuild
  useEffect(() => {
    let cancelled = false;
    void fetchRuntimeCardConfigJson().then((runtimeJson) => {
      if (cancelled || !runtimeJson) return;
      const merged = mergeCardConfig(
        baseCardConfig,
        runtimeJson,
        window.location.search,
        window.location.hash
      );
      setConfig(merged.config);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onHash = () => {
      const nextHashParty = window.location.hash === '#party';
      setHashForce((prev) => {
        if (prev && !nextHashParty && !queryPreview) {
          goToStage('hero');
        } else if (!prev && nextHashParty) {
          goToStage('celebration');
        }
        return nextHashParty;
      });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [queryPreview, goToStage]);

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
  const { supported: webglSupported, quality } = useQuality();
  const online = useOnlineStatus();
  const audio = useAudioEngine();

  // iOS Gyro permission support
  const [gyroNeeded] = useState<boolean>(() => {
    const DOE =
      typeof window !== 'undefined'
        ? (window.DeviceOrientationEvent as unknown as {
            requestPermission?: () => Promise<string>;
          })
        : undefined;
    return typeof DOE?.requestPermission === 'function';
  });
  const [gyroEnabled, setGyroEnabled] = useState(false);

  const requestGyro = async () => {
    const DOE = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<string>;
    };
    try {
      const res = await DOE?.requestPermission?.();
      if (res === 'granted') setGyroEnabled(true);
    } catch {
      // ignore declined permission
    }
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-quality', quality);
  }, [quality]);

  const fireConfetti = useCallback(() => {
    dispatch({ type: 'TRIGGER_CONFETTI' });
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
  }, [dispatch, audio, reducedMotion]);

  const handleBlowOut = useCallback(() => {
    if (!flamesLitRef.current) return;
    flamesLitRef.current = false;
    dispatch({ type: 'BLOW_CANDLES' });
    audio.playSfx('blow');
    window.setTimeout(() => fireConfetti(), 220);
  }, [dispatch, audio, fireConfetti]);

  const blowDetector = useBlowDetector(handleBlowOut, audio.setDucking);
  const { stopListening: stopMicListening } = blowDetector;

  useEffect(() => {
    if (stage !== 'celebration') {
      stopMicListening();
    }
  }, [stage, stopMicListening]);

  // Fallback readiness if WebGL fails or GLB error occurs
  useEffect(() => {
    if (!webglSupported || webglLost) {
      dispatch({ type: 'SET_ASSETS_READY', ready: true });
      return;
    }
    const maxWait = window.setTimeout(() => {
      dispatch({ type: 'SET_ASSETS_READY', ready: true });
    }, 5000);
    return () => window.clearTimeout(maxWait);
  }, [webglSupported, webglLost, dispatch]);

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
        goToStage('celebration');
        dispatch({ type: 'RELIGHT_CANDLES' });
        if (gatePassed) fireConfetti();
      } else {
        dispatch({ type: 'SET_MIDNIGHT_TOAST', open: true });
        audio.playSfx('chime');
      }
    }
    setPrevMode(countdown.mode);
  }, [countdown.mode, prevMode, gatePassed, stage, goToStage, dispatch, fireConfetti, audio]);

  // Radial light-flash overlay pulse on stage transition
  const [showFlash, setShowFlash] = useState(false);
  useEffect(() => {
    if (flashSignal === 0 || reducedMotion) return;
    setShowFlash(true);
    const id = window.setTimeout(() => setShowFlash(false), 360);
    return () => window.clearTimeout(id);
  }, [flashSignal, reducedMotion]);

  const handleBegin = useCallback(
    async (startMuted: boolean) => {
      await audio.unlock(startMuted);
      dispatch({ type: 'PASS_GATE' });
      triggerHaptic(12);
      if (stage === 'celebration') {
        fireConfetti();
      }
    },
    [audio, dispatch, stage, fireConfetti]
  );

  const handleSelectStage = useCallback(
    (next: StageId) => {
      goToStage(next);
      triggerHaptic(10);
      if (next === 'celebration') fireConfetti();
    },
    [goToStage, fireConfetti]
  );

  const handleNext = useCallback(() => {
    nextStage();
    triggerHaptic(10);
  }, [nextStage]);

  const handleBack = useCallback(() => {
    prevStage();
    triggerHaptic(10);
  }, [prevStage]);

  // Keyboard navigation (disabled when any modal is open or inside scrollable/input areas)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!gatePassed || flowerCrownOpen || creditsOpen) return;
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
      if (e.key === 'ArrowRight') handleNext();
      else if (e.key === 'ArrowLeft') handleBack();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gatePassed, flowerCrownOpen, creditsOpen, handleNext, handleBack]);

  // Focus active stage heading on stage transition after gate is passed
  useEffect(() => {
    if (!gatePassed || flowerCrownOpen || creditsOpen) return;
    const raf = requestAnimationFrame(() => {
      const heading = document.querySelector<HTMLElement>('[data-stage-heading]');
      heading?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(raf);
  }, [stage, gatePassed, flowerCrownOpen, creditsOpen]);

  const handleToggleLights = useCallback(() => {
    dispatch({ type: 'TOGGLE_LIGHTS' });
    audio.playSfx('switch');
    triggerHaptic(18);
  }, [dispatch, audio]);

  const handleOpenDoor = useCallback(() => {
    dispatch({ type: 'OPEN_DOOR' });
    audio.playSfx('door');
    triggerHaptic(18);
  }, [dispatch, audio]);

  const handleReturnInside = useCallback(() => {
    audio.playSfx('door');
    triggerHaptic(18);
    goToStage('gift');
  }, [audio, goToStage]);

  const handleUnwrapGift = useCallback(() => {
    dispatch({ type: 'UNWRAP_GIFT' });
    audio.playSfx('gift');
    triggerHaptic([20, 30, 25]);
  }, [dispatch, audio]);

  const handleReplay = useCallback(() => {
    blowDetector.reset();
    dispatch({ type: 'REPLAY' });
  }, [blowDetector, dispatch]);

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

      {/* Radial Light-Flash Transition Overlay */}
      {showFlash && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 transition-opacity duration-300"
          style={{
            background:
              'radial-gradient(circle at center, rgba(255,255,255,0.42) 0%, rgba(255,79,163,0.12) 45%, transparent 75%)',
          }}
        />
      )}

      {/* Persistent 3D WebGL Canvas */}
      {webglSupported && !webglLost ? (
        <CanvasErrorBoundary fallback={fallback2d}>
          <Suspense fallback={fallback2d}>
            <LazyBirthdayCanvas
              isDark={resolvedTheme === 'dark'}
              photoUrl={config.photoUrl}
              reducedMotion={reducedMotion}
              visible={pageVisible}
              quality={quality}
              micLevel={blowDetector.level}
              eventSourceRef={rootRef}
              onToggleLights={handleToggleLights}
              onOpenDoor={handleOpenDoor}
              onReturnInside={handleReturnInside}
              onUnwrapGift={handleUnwrapGift}
              onBlowTap={handleBlowOut}
            />
          </Suspense>
        </CanvasErrorBoundary>
      ) : (
        fallback2d
      )}

      {/* Offline Status Banner */}
      {!online && (
        <div
          role="status"
          className="pointer-events-auto relative z-30 mx-auto mt-2 inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--glass)] px-3 py-1 text-xs font-semibold text-[var(--fg)]"
        >
          <WifiOff className="h-3.5 w-3.5 text-[var(--accent-c)]" aria-hidden="true" />
          Offline mode — cached 3D scenes active
        </div>
      )}

      {/* Persistent Top Controls */}
      <header className="landscape-compact pointer-events-none relative z-20 flex items-center justify-between gap-2 px-4 pt-3 sm:px-6 sm:pt-4">
        <button
          type="button"
          onClick={() => handleSelectStage('hero')}
          className="glass-pill touch-target pointer-events-auto px-4 py-2 text-xs font-bold tracking-wide text-[var(--fg)] transition hover:scale-[1.03]"
        >
          ✦ {config.name}
        </button>

        <div className="pointer-events-auto">
          <Stepper
            currentStage={stage}
            completedChapters={completedChapters}
            onSelectStage={handleSelectStage}
          />
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {gyroNeeded && !gyroEnabled && (
            <Button
              variant="glass"
              iconOnly
              onClick={requestGyro}
              aria-label="Enable motion parallax"
              title="Enable gyro parallax"
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}

          <Button
            variant="glass"
            iconOnly
            onClick={audio.toggleMute}
            aria-label={audio.muted ? 'Unmute audio' : 'Mute audio'}
            aria-pressed={!audio.muted}
            title={audio.muted ? 'Unmute audio' : 'Mute audio'}
          >
            {audio.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </Button>

          <Button
            variant="glass"
            iconOnly
            onClick={toggleTheme}
            aria-label={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        </div>
      </header>

      {/* Main Stage UI */}
      <main className="landscape-compact pointer-events-none relative z-10 flex flex-1 flex-col justify-between px-4 pb-4 pt-2 sm:px-6 sm:pb-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={stage}
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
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
                  goToStage('celebration');
                  fireConfetti();
                }}
                onNext={handleNext}
                onBack={handleBack}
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
                blowLevel={blowDetector.level}
                reducedMotion={reducedMotion}
                onStartMicBlow={blowDetector.startListening}
                onTapBlow={handleBlowOut}
                onRelight={() => {
                  dispatch({ type: 'RELIGHT_CANDLES' });
                  blowDetector.reset();
                  audio.playSfx('chime');
                }}
                onBurstConfetti={fireConfetti}
                onOpenFlowerCrown={() => dispatch({ type: 'SET_FLOWER_CROWN_OPEN', open: true })}
                onBack={handleBack}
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
                reducedMotion={reducedMotion}
                onBack={handleBack}
                onNext={() => goToStage('finale')}
              />
            )}

            {stage === 'finale' && (
              <FinaleOverlay
                name={config.name}
                countdown={countdown}
                wishCount={wishCount}
                reducedMotion={reducedMotion}
                onMakeWish={() => {
                  dispatch({ type: 'MAKE_WISH' });
                  fireConfetti();
                }}
                onReplay={handleReplay}
                onBack={handleBack}
                onJumpStage={handleSelectStage}
                onOpenFlowerCrown={() => dispatch({ type: 'SET_FLOWER_CROWN_OPEN', open: true })}
                onModalChange={(open) => dispatch({ type: 'SET_CREDITS_OPEN', open })}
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
          <Button
            variant="primary"
            onClick={() => {
              dispatch({ type: 'SET_MIDNIGHT_TOAST', open: false });
              goToStage('celebration');
              fireConfetti();
            }}
            className="px-3.5 py-1.5 text-xs"
          >
            Celebrate
          </Button>
          <Button
            variant="glass"
            onClick={() => dispatch({ type: 'SET_MIDNIGHT_TOAST', open: false })}
            aria-label="Dismiss midnight notification"
            className="px-2.5 py-1 text-xs text-[var(--muted)]"
          >
            Later
          </Button>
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

      {/* Sketchfab Flower Crown Interactive Embed (with offline fallback) */}
      <FlowerCrownModal
        open={flowerCrownOpen}
        onClose={() => dispatch({ type: 'SET_FLOWER_CROWN_OPEN', open: false })}
      />
    </div>
  );
}
