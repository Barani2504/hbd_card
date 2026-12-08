import { memo, Suspense, useEffect, useRef, useState, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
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
import type { QualityTier } from '../hooks/useWebGLSupport';

preloadCriticalModels();

const CAMERA_PRESETS: Record<StageId, { pos: [number, number, number]; target: [number, number, number] }> = {
  hero: { pos: [0, 1.7, 7.1], target: [0, 0.25, 0] },
  'dark-room': { pos: [0, 0.5, 4.6], target: [0, 0.35, 0] },
  'empty-room': { pos: [0.15, 1.0, 5.8], target: [0, 0.25, 0] },
  hallway: { pos: [-0.3, 0.9, 5.4], target: [0, 0.25, 0] },
  gift: { pos: [0, 1.3, 4.7], target: [0, 0.15, 0] },
  celebration: { pos: [0, 1.7, 6.7], target: [0, 0.3, 0] },
  letter: { pos: [0, 1.0, 6.0], target: [0, 0.2, 0] },
  finale: { pos: [0, 1.7, 6.9], target: [0, 0.3, 0] },
};

function ProgressBridge({
  onProgress,
}: {
  onProgress: (percent: number, active: boolean) => void;
}) {
  const { progress, active, loaded, total } = useProgress();
  useEffect(() => {
    const effectivePercent = total > 0 && loaded >= total && !active ? 100 : progress;
    onProgress(effectivePercent, active);
  }, [progress, active, loaded, total, onProgress]);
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

function ParallaxGroup({
  reducedMotion,
  children,
}: {
  reducedMotion: boolean;
  children: React.ReactNode;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.x = e.clientX / window.innerWidth - 0.5;
      pointer.current.y = e.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  useFrame((_, rawDelta) => {
    if (!groupRef.current) return;
    const dt = Math.min(rawDelta, 0.05);
    const tx = reducedMotion ? 0 : pointer.current.x * 0.12;
    const ty = reducedMotion ? 0 : -pointer.current.y * 0.08;
    const alpha = reducedMotion ? 1 : 1 - Math.exp(-dt * 5);
    groupRef.current.rotation.y += (tx - groupRef.current.rotation.y) * alpha;
    groupRef.current.rotation.x += (ty - groupRef.current.rotation.x) * alpha;
  });

  return <group ref={groupRef}>{children}</group>;
}

export interface BirthdayCanvasProps {
  stage: StageId;
  isDark: boolean;
  lightsOn: boolean;
  doorOpen: boolean;
  giftUnwrapped: boolean;
  flamesLit: boolean;
  burstSignal: number;
  photoUrl: string;
  reducedMotion: boolean;
  visible: boolean;
  quality: QualityTier;
  eventSourceRef?: RefObject<HTMLDivElement | null>;
  onContextLostFallback?: () => void;
  onToggleLights: () => void;
  onOpenDoor: () => void;
  onReturnInside: () => void;
  onUnwrapGift: () => void;
  onBlowTap: () => void;
  onProgress: (percent: number, active: boolean) => void;
}

const BirthdayCanvas = memo(function BirthdayCanvas({
  stage,
  isDark,
  lightsOn,
  doorOpen,
  giftUnwrapped,
  flamesLit,
  burstSignal,
  photoUrl,
  reducedMotion,
  visible,
  quality: initialQuality,
  eventSourceRef,
  onContextLostFallback,
  onToggleLights,
  onOpenDoor,
  onReturnInside,
  onUnwrapGift,
  onBlowTap,
  onProgress,
}: BirthdayCanvasProps) {
  const [runtimeQuality, setRuntimeQuality] = useState<QualityTier>(initialQuality);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    preloadModelsForStage(stage);
  }, [stage]);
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
            onContextLostFallback?.();
          };
          const handleRestored = () => {
            setContextLost(false);
          };
          canvas.addEventListener('webglcontextlost', handleLost, false);
          canvas.addEventListener('webglcontextrestored', handleRestored, false);
        }}
      >
        <PerformanceMonitor
          onDecline={() =>
            setRuntimeQuality((q) => (q === 'high' ? 'medium' : 'low'))
          }
          onIncline={() =>
            setRuntimeQuality((q) => (q === 'low' ? 'medium' : 'high'))
          }
        />

        <ProgressBridge onProgress={onProgress} />
        <StageCameraControls stage={stage} reducedMotion={reducedMotion} />

        <hemisphereLight
          args={[
            isDarkRoomDim ? '#2b2250' : '#ffffff',
            isDarkRoomDim ? '#090518' : '#7c5cff',
            isDarkRoomDim ? 0.25 : 0.95,
          ]}
        />
        <directionalLight
          position={[4, 8, 6]}
          intensity={isDarkRoomDim ? 0.15 : 1.15}
          color="#fff9f0"
        />
        <pointLight
          position={[-5, 3, 4]}
          intensity={isDarkRoomDim ? 0.1 : 1.5}
          color="#ff4fa3"
          distance={20}
        />
        <pointLight
          position={[5, 2, -2]}
          intensity={isDarkRoomDim ? 0.1 : 1.1}
          color="#55d8ff"
          distance={20}
        />

        {!isDarkRoomDim && (
          <Environment
            resolution={runtimeQuality === 'low' ? 32 : 64}
            frames={1}
          >
            <Lightformer intensity={2.0} position={[0, 5, 4]} scale={[10, 4, 1]} color="#fff7eb" />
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

        <ParallaxGroup reducedMotion={reducedMotion}>
          <Suspense fallback={null}>
            {stage === 'hero' && <HeroScene reducedMotion={reducedMotion} />}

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
                reducedMotion={reducedMotion}
                showCrown={stage === 'celebration' || stage === 'finale'}
                onBlowTap={onBlowTap}
              />
            )}

            {stage === 'letter' && (
              <LetterFrame3D photoUrl={photoUrl} reducedMotion={reducedMotion} />
            )}
          </Suspense>
        </ParallaxGroup>

        {runtimeQuality === 'high' && !reducedMotion && (
          <EffectComposer multisampling={4}>
            <Bloom
              luminanceThreshold={0.88}
              intensity={0.35}
              mipmapBlur
            />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
});

export default BirthdayCanvas;
