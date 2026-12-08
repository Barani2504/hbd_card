import { memo, Suspense, useEffect, useRef, useState, type RefObject } from 'react';
import { Canvas, events, useFrame, useThree, type RootStore } from '@react-three/fiber';
import {
  CameraControls,
  Environment,
  Lightformer,
  PerformanceMonitor,
  Stars,
  useProgress,
} from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';
import type { StageId } from './sceneTypes';
import { preloadCriticalModels, preloadModelsForStage } from './preloadModels';
import { HeroScene } from './HeroScene';
import { StoryScenes } from './StoryScenes';
import { CelebrationScene } from './CelebrationScene';
import { LetterFrame3D } from './LetterFrame3D';
import type { QualityTier } from '../hooks/useQuality';
import { useStoryStore } from '../store/useStoryStore';

preloadCriticalModels();

const CAMERA_PRESETS: Record<StageId, { pos: [number, number, number]; target: [number, number, number] }> = {
  hero: { pos: [0, 1.7, 7.1], target: [0, 0.25, 0] },
  'dark-room': { pos: [0, 0.5, 4.6], target: [0, 0.35, 0] },
  'empty-room': { pos: [2.4, 1.35, 3.2], target: [-2.4, 0.45, -0.35] },
  hallway: { pos: [0.05, 1.05, 5.8], target: [0.05, 0.25, 0] },
  gift: { pos: [1.5, 1.35, 4.1], target: [-0.35, -0.05, 0] },
  celebration: { pos: [0, 1.45, 5.1], target: [0, -0.25, -0.15] },
  letter: { pos: [0, 1.0, 6.0], target: [0, 0.2, 0] },
  finale: { pos: [0, 1.5, 5.3], target: [0, -0.25, -0.15] },
};

function ProgressBridge() {
  const { progress, active, loaded, total } = useProgress();
  const dispatch = useStoryStore((s) => s.dispatch);
  useEffect(() => {
    const effectivePercent = total > 0 && loaded >= total && !active ? 100 : progress;
    dispatch({ type: 'SET_PROGRESS', percent: effectivePercent, active });
  }, [progress, active, loaded, total, dispatch]);
  return null;
}

function StageCameraControls({
  stage,
  reducedMotion,
}: {
  stage: StageId;
  reducedMotion: boolean;
}) {
  const controlsRef = useRef<React.ComponentRef<typeof CameraControls>>(null);
  const { size } = useThree();
  const initializedRef = useRef(false);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const preset = CAMERA_PRESETS[stage];
    const aspect = size.width / Math.max(1, size.height);
    const portraitBoost = aspect < 0.75 ? 1.8 : aspect < 1 ? 0.9 : 0;

    const animate = initializedRef.current && !reducedMotion;
    initializedRef.current = true;
    void controls.setLookAt(
      preset.pos[0],
      preset.pos[1],
      preset.pos[2] + portraitBoost,
      preset.target[0],
      preset.target[1],
      preset.target[2],
      animate
    );
  }, [stage, size.width, size.height, reducedMotion]);

  return (
    <CameraControls
      ref={controlsRef}
      makeDefault
      smoothTime={0.45}
      minAzimuthAngle={-Math.PI * 0.45}
      maxAzimuthAngle={Math.PI * 0.45}
      minPolarAngle={Math.PI * 0.2}
      maxPolarAngle={Math.PI * 0.65}
      dollySpeed={0}
      truckSpeed={0}
    />
  );
}

function ParallaxAndSwayGroup({
  reducedMotion,
  stage,
  children,
}: {
  reducedMotion: boolean;
  stage: StageId;
  children: React.ReactNode;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const gyro = useRef({ x: 0, y: 0 });
  const transitionScale = useRef(1);
  const prevStage = useRef(stage);

  useEffect(() => {
    if (prevStage.current !== stage && !reducedMotion) {
      transitionScale.current = 0.93;
    }
    prevStage.current = stage;
  }, [stage, reducedMotion]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.x = e.clientX / window.innerWidth - 0.5;
      pointer.current.y = e.clientY / window.innerHeight - 0.5;
    };
    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.gamma !== null && e.beta !== null) {
        gyro.current.x = Math.max(-1, Math.min(1, e.gamma / 45)) * 0.5;
        gyro.current.y = Math.max(-1, Math.min(1, (e.beta - 45) / 45)) * 0.5;
      }
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('deviceorientation', onOrient, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('deviceorientation', onOrient);
    };
  }, []);

  useFrame(({ clock }, rawDelta) => {
    if (!groupRef.current) return;
    const dt = Math.min(rawDelta, 0.05);
    // Keep room-based stages completely fixed in world space so walls/floor never wobble or tilt;
    // CameraControls orbits the camera cleanly so everything inside the room moves together.
    const isFixedRoomStage =
      stage === 'dark-room' ||
      stage === 'empty-room' ||
      stage === 'hallway' ||
      stage === 'gift' ||
      stage === 'celebration' ||
      stage === 'finale';

    if (isFixedRoomStage || reducedMotion) {
      groupRef.current.rotation.set(0, 0, 0);
      groupRef.current.scale.setScalar(1);
      return;
    }

    const t = clock.elapsedTime;
    const swayX = Math.sin(t * 0.65) * 0.014;
    const swayY = Math.cos(t * 0.5) * 0.01;
    const tx = (pointer.current.x + gyro.current.x) * 0.12 + swayX;
    const ty = -(pointer.current.y + gyro.current.y) * 0.08 + swayY;
    const alpha = 1 - Math.exp(-dt * 5);

    groupRef.current.rotation.y += (tx - groupRef.current.rotation.y) * alpha;
    groupRef.current.rotation.x += (ty - groupRef.current.rotation.x) * alpha;

    transitionScale.current += (1 - transitionScale.current) * Math.min(1, dt * 8);
    groupRef.current.scale.setScalar(transitionScale.current);
  });

  return <group ref={groupRef}>{children}</group>;
}

export interface BirthdayCanvasProps {
  isDark: boolean;
  photoUrl: string;
  reducedMotion: boolean;
  visible: boolean;
  quality: QualityTier;
  micLevel: number;
  eventSourceRef?: RefObject<HTMLDivElement | null>;
  onToggleLights: () => void;
  onOpenDoor: () => void;
  onReturnInside: () => void;
  onUnwrapGift: () => void;
  onBlowTap: () => void;
}

function createUiAwareEvents(store: RootStore) {
  const manager = events(store);
  if (manager.handlers) {
    const wrapped = { ...manager.handlers };
    for (const key of Object.keys(wrapped) as Array<keyof typeof wrapped>) {
      const fn = wrapped[key];
      wrapped[key] = (ev: Event) => {
        const target = ev.target as Element | null;
        if (
          target?.closest?.(
            'header, main, [role="dialog"], [role="status"], button, a, input, select, textarea'
          )
        ) {
          return;
        }
        fn(ev);
      };
    }
    manager.handlers = wrapped;
  }
  return manager;
}

const BirthdayCanvas = memo(function BirthdayCanvas({
  isDark,
  photoUrl,
  reducedMotion,
  visible,
  quality: initialQuality,
  micLevel,
  eventSourceRef,
  onToggleLights,
  onOpenDoor,
  onReturnInside,
  onUnwrapGift,
  onBlowTap,
}: BirthdayCanvasProps) {
  const stage = useStoryStore((s) => s.stage);
  const gatePassed = useStoryStore((s) => s.gatePassed);
  const lightsOn = useStoryStore((s) => s.lightsOn);
  const doorOpen = useStoryStore((s) => s.doorOpen);
  const giftUnwrapped = useStoryStore((s) => s.giftUnwrapped);
  const flamesLit = useStoryStore((s) => s.flamesLit);
  const burstSignal = useStoryStore((s) => s.burstSignal);
  const dispatch = useStoryStore((s) => s.dispatch);

  const [runtimeQuality, setRuntimeQuality] = useState<QualityTier>(initialQuality);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    preloadModelsForStage(stage);
  }, [stage]);

  useEffect(() => {
    document.documentElement.setAttribute('data-quality', runtimeQuality);
  }, [runtimeQuality]);

  const isDarkRoomDim = stage === 'dark-room' && !lightsOn;
  const maxDpr = runtimeQuality === 'low' ? 1.25 : 2;
  const eventSource =
    eventSourceRef?.current ??
    (typeof document !== 'undefined' ? (document.getElementById('root') ?? undefined) : undefined);

  return (
    <div
      className="fixed inset-0 z-0 select-none"
      style={{ touchAction: 'pan-y' }}
      role="region"
      aria-label="Interactive 3D birthday scene. Drag to rotate."
    >
      <Canvas
        dpr={[1, maxDpr]}
        frameloop={visible && !contextLost ? 'always' : 'demand'}
        camera={{ position: [0, 1.7, 7.1], fov: 42, near: 0.1, far: 100 }}
        eventSource={eventSource ?? undefined}
        eventPrefix="client"
        events={createUiAwareEvents}
        gl={{
          antialias: runtimeQuality !== 'low',
          alpha: true,
          powerPreference: 'high-performance',
        }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
          const canvas = gl.domElement;
          const handleLost = (e: Event) => {
            e.preventDefault();
            setContextLost(true);
            dispatch({ type: 'SET_WEBGL_LOST', lost: true });
          };
          const handleRestored = () => {
            setContextLost(false);
            dispatch({ type: 'SET_WEBGL_LOST', lost: false });
          };
          canvas.addEventListener('webglcontextlost', handleLost, false);
          canvas.addEventListener('webglcontextrestored', handleRestored, false);
        }}
      >
        <PerformanceMonitor
          onDecline={() => setRuntimeQuality((q) => (q === 'high' ? 'medium' : 'low'))}
          onIncline={() => setRuntimeQuality((q) => (q === 'low' ? 'medium' : 'high'))}
        />

        <ProgressBridge />
        <StageCameraControls stage={stage} reducedMotion={reducedMotion} />

        {/* Distinct light vs dark theme lighting presets */}
        <hemisphereLight
          args={[
            isDarkRoomDim ? '#2b2250' : isDark ? '#e6deff' : '#fff8f3',
            isDarkRoomDim ? '#090518' : isDark ? '#4a2b8f' : '#d6c2ff',
            isDarkRoomDim ? 0.25 : isDark ? 0.85 : 1.15,
          ]}
        />
        <directionalLight
          position={[4, 8, 6]}
          intensity={isDarkRoomDim ? 0.15 : isDark ? 1.0 : 1.35}
          color={isDark ? '#fff5eb' : '#ffffff'}
        />
        <pointLight
          position={[-5, 3, 4]}
          intensity={isDarkRoomDim ? 0.1 : isDark ? 1.6 : 1.1}
          color="#ff4fa3"
          distance={20}
        />
        <pointLight
          position={[5, 2, -2]}
          intensity={isDarkRoomDim ? 0.1 : isDark ? 1.2 : 0.9}
          color="#55d8ff"
          distance={20}
        />

        {!isDarkRoomDim && (
          <Environment resolution={runtimeQuality === 'low' ? 32 : 64} frames={1}>
            <Lightformer intensity={isDark ? 1.8 : 2.4} position={[0, 5, 4]} scale={[10, 4, 1]} color="#fff7eb" />
            <Lightformer intensity={1.4} position={[-5, 2, 2]} scale={[6, 6, 1]} color="#ff8fc2" />
            <Lightformer intensity={1.4} position={[5, 2, -2]} scale={[6, 6, 1]} color="#a78bfa" />
          </Environment>
        )}

        {(isDark || stage === 'dark-room' || stage === 'hallway') && (
          <Stars
            radius={45}
            depth={25}
            count={runtimeQuality === 'low' ? 300 : 850}
            factor={3}
            saturation={0.5}
            fade
            speed={reducedMotion ? 0 : 0.4}
          />
        )}

        <ParallaxAndSwayGroup reducedMotion={reducedMotion} stage={stage}>
          <Suspense fallback={null}>
            {stage === 'hero' && (
              <HeroScene reducedMotion={reducedMotion} gatePassed={gatePassed} />
            )}

            {(stage === 'dark-room' ||
              stage === 'empty-room' ||
              stage === 'hallway' ||
              stage === 'gift') && (
              <StoryScenes
                stage={stage}
                lightsOn={lightsOn}
                doorOpen={doorOpen}
                giftUnwrapped={giftUnwrapped}
                reducedMotion={reducedMotion}
                onToggleLights={onToggleLights}
                onOpenDoor={onOpenDoor}
                onReturnInside={onReturnInside}
                onUnwrapGift={onUnwrapGift}
              />
            )}

            {(stage === 'celebration' || stage === 'finale') && (
              <CelebrationScene
                flamesLit={flamesLit}
                burstSignal={burstSignal}
                micLevel={micLevel}
                photoUrl={photoUrl}
                reducedMotion={reducedMotion}
                showCrown={stage === 'celebration' || stage === 'finale'}
                onBlowTap={onBlowTap}
              />
            )}

            {stage === 'letter' && (
              <LetterFrame3D photoUrl={photoUrl} reducedMotion={reducedMotion} />
            )}
          </Suspense>
        </ParallaxAndSwayGroup>

        {runtimeQuality === 'high' && !reducedMotion && (
          <EffectComposer multisampling={4}>
            <Bloom luminanceThreshold={0.88} intensity={0.35} mipmapBlur />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
});

export default BirthdayCanvas;
