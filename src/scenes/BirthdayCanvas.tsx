import { Suspense, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls, Stars, useProgress } from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';
import type { StageId } from './sceneTypes';
import { HeroScene } from './HeroScene';
import { StoryScenes } from './StoryScenes';
import { CelebrationScene } from './CelebrationScene';
import { LetterFrame3D } from './LetterFrame3D';
import type { QualityTier } from '../hooks/useWebGLSupport';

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
  const { progress, active } = useProgress();
  useEffect(() => {
    onProgress(progress, active);
  }, [progress, active, onProgress]);
  return null;
}

function CameraRig({
  stage,
  reducedMotion,
}: {
  stage: StageId;
  reducedMotion: boolean;
}) {
  const { camera, size } = useThree();
  const targetVec = useRef(new THREE.Vector3(0, 0.2, 0));
  const posVec = useRef(new THREE.Vector3(0, 1.4, 6.2));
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
    const dt = Math.min(rawDelta, 0.05);
    const preset = CAMERA_PRESETS[stage];
    const aspect = size.width / Math.max(1, size.height);
    const portraitBoost = aspect < 0.75 ? 1.8 : aspect < 1 ? 0.9 : 0;

    const px = reducedMotion ? 0 : pointer.current.x * 0.45;
    const py = reducedMotion ? 0 : pointer.current.y * 0.25;

    posVec.current.set(
      preset.pos[0] + px,
      preset.pos[1] - py,
      preset.pos[2] + portraitBoost
    );
    targetVec.current.set(...preset.target);

    const alpha = reducedMotion ? 1 : 1 - Math.exp(-dt * 4.5);
    camera.position.lerp(posVec.current, alpha);
    camera.lookAt(targetVec.current);
  });

  return null;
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
  onToggleLights: () => void;
  onOpenDoor: () => void;
  onReturnInside: () => void;
  onUnwrapGift: () => void;
  onBlowTap: () => void;
  onProgress: (percent: number, active: boolean) => void;
}

export default function BirthdayCanvas({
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
  quality,
  onToggleLights,
  onOpenDoor,
  onReturnInside,
  onUnwrapGift,
  onBlowTap,
  onProgress,
}: BirthdayCanvasProps) {
  const isDarkRoomDim = stage === 'dark-room' && !lightsOn;
  const maxDpr = quality === 'low' ? 1.25 : 2;

  return (
    <div
      className="fixed inset-0 z-0 select-none"
      style={{ touchAction: 'pan-y' }}
      role="region"
      aria-label="Interactive 3D birthday scene. Drag to rotate."
    >
      <Canvas
        dpr={[1, maxDpr]}
        frameloop={visible ? 'always' : 'demand'}
        camera={{ position: [0, 1.4, 6.2], fov: 42, near: 0.1, far: 100 }}
        gl={{ antialias: quality !== 'low', alpha: true, powerPreference: 'high-performance' }}
      >
        <ProgressBridge onProgress={onProgress} />
        <CameraRig stage={stage} reducedMotion={reducedMotion} />

        {/* Ambient & Rim Lighting */}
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

        {!isDarkRoomDim && quality === 'high' && !reducedMotion && (
          <Environment resolution={64}>
            <Lightformer intensity={2.2} position={[0, 5, 4]} scale={[10, 4, 1]} color="#fff7eb" />
            <Lightformer intensity={1.5} position={[-5, 2, 2]} scale={[6, 6, 1]} color="#ff8fc2" />
            <Lightformer intensity={1.5} position={[5, 2, -2]} scale={[6, 6, 1]} color="#a78bfa" />
          </Environment>
        )}

        {(isDark || stage === 'dark-room' || stage === 'hallway') && (
          <Stars
            radius={45}
            depth={25}
            count={quality === 'low' ? 350 : 900}
            factor={3}
            saturation={0.5}
            fade
            speed={reducedMotion ? 0 : 0.4}
          />
        )}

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

        <OrbitControls
          makeDefault
          enablePan={false}
          enableZoom={false}
          enableDamping
          dampingFactor={0.06}
          minPolarAngle={Math.PI * 0.22}
          maxPolarAngle={Math.PI * 0.62}
        />

        {quality === 'high' && !reducedMotion && (
          <EffectComposer multisampling={0}>
            <Bloom
              luminanceThreshold={0.82}
              intensity={0.42}
              mipmapBlur
            />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
}
