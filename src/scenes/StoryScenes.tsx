import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import type { StageId } from './sceneTypes';
import { ModelWithFallback } from './ModelWithFallback';
import {
  ProceduralDoor,
  ProceduralGhost,
  ProceduralGift,
  ProceduralLightBulb,
} from './ProceduralFallbacks';

interface StoryScenesProps {
  stage: StageId;
  lightsOn: boolean;
  doorOpen: boolean;
  giftUnwrapped: boolean;
  reducedMotion: boolean;
  onToggleLights: () => void;
  onOpenDoor: () => void;
  onReturnInside: () => void;
  onUnwrapGift: () => void;
}

export function StoryScenes({
  stage,
  lightsOn,
  doorOpen,
  giftUnwrapped,
  reducedMotion,
  onToggleLights,
  onOpenDoor,
  onReturnInside,
  onUnwrapGift,
}: StoryScenesProps) {
  const ghostRef = useRef<THREE.Group>(null);
  const giftRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (ghostRef.current && !reducedMotion) {
      ghostRef.current.position.y = 0.65 + Math.sin(t * 2.1) * 0.18;
      ghostRef.current.rotation.y = Math.sin(t * 0.9) * 0.25;
    }
    if (giftRef.current && !reducedMotion) {
      giftRef.current.rotation.y = giftUnwrapped ? t * 0.7 : Math.sin(t * 0.9) * 0.18;
      const pulse = giftUnwrapped ? 1.08 : 1 + Math.max(0, Math.sin(t * 2.4)) * 0.04;
      giftRef.current.scale.setScalar(pulse);
    }
  });

  if (stage === 'dark-room') {
    return (
      <group position={[0, -0.4, 0]}>
        <pointLight
          position={[0, 1.4, 0.8]}
          color={lightsOn ? '#ffd98e' : '#4a3f78'}
          intensity={lightsOn ? 9 : 0.9}
          distance={12}
        />
        <mesh position={[0, 2.2, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 1.8, 8]} />
          <meshStandardMaterial color="#38304f" />
        </mesh>
        <Float speed={reducedMotion ? 0 : 1.6} floatIntensity={reducedMotion ? 0 : 0.25}>
          <ModelWithFallback
            url="/models/light-bulb.glb"
            targetSize={1.85}
            centerY
            position={[0, 0.85, 0]}
            emissiveTint={lightsOn ? '#ffcf6e' : '#2d244d'}
            emissiveIntensity={lightsOn ? 1.5 : 0.15}
            onClick={onToggleLights}
            fallback={<ProceduralLightBulb lit={lightsOn} scale={1.15} />}
          />
        </Float>
        {lightsOn && !reducedMotion && (
          <Sparkles count={35} scale={5} size={2.2} speed={0.5} color="#ffd36e" />
        )}
      </group>
    );
  }

  if (stage === 'empty-room') {
    return (
      <group position={[0, -1.0, 0]}>
        <pointLight position={[0, 3.2, 2.5]} color="#ffe6bf" intensity={7} distance={16} />
        <group position={[0, -0.3, -2.5]}>
          <ModelWithFallback
            url="/models/room-backdrop.glb"
            targetSize={6.2}
            position={[0, 0, 0]}
            fallback={
              <mesh position={[0, 1.6, -1]}>
                <boxGeometry args={[6.5, 4, 0.2]} />
                <meshStandardMaterial color="#332659" roughness={0.85} />
              </mesh>
            }
          />
        </group>
        <group position={[-0.35, 0.05, 0.9]} rotation={[0, doorOpen ? -0.45 : 0, 0]}>
          <ModelWithFallback
            url="/models/wooden-door.glb"
            targetSize={2.35}
            onClick={onOpenDoor}
            fallback={<ProceduralDoor open={doorOpen} scale={1.05} />}
          />
        </group>
      </group>
    );
  }

  if (stage === 'hallway') {
    return (
      <group position={[0, -1.0, 0]}>
        <pointLight position={[-1.5, 2.5, 1.5]} color="#9e7bff" intensity={5.5} distance={14} />
        <pointLight position={[1.8, 1.6, 1.2]} color="#55d8ff" intensity={3} distance={10} />
        <group ref={ghostRef} position={[-1.3, 0.65, 0.5]}>
          <ModelWithFallback
            url="/models/ghost.glb"
            targetSize={1.7}
            emissiveTint="#7c5cff"
            emissiveIntensity={0.45}
            fallback={<ProceduralGhost scale={1.15} />}
          />
        </group>
        <group position={[1.15, 0.05, 0.2]} rotation={[0, -0.3, 0]}>
          <ModelWithFallback
            url="/models/wooden-door.glb"
            targetSize={2.45}
            onClick={onReturnInside}
            fallback={<ProceduralDoor open={false} scale={1.05} />}
          />
        </group>
        {!reducedMotion && (
          <Sparkles count={30} scale={6} size={1.8} speed={0.35} color="#a78bfa" />
        )}
      </group>
    );
  }

  // stage === 'gift'
  return (
    <group position={[0, -0.85, 0]}>
      <pointLight
        position={[0, 3.2, 2.2]}
        color={giftUnwrapped ? '#ff84c1' : '#ffd36e'}
        intensity={giftUnwrapped ? 10 : 7}
        distance={14}
      />
      <mesh position={[0, -0.08, 0]}>
        <cylinderGeometry args={[1.6, 1.75, 0.14, 48]} />
        <meshStandardMaterial color="#3c266e" metalness={0.65} roughness={0.3} />
      </mesh>
      <group ref={giftRef} position={[0, 0, 0]}>
        <ModelWithFallback
          url="/models/gift-box.glb"
          targetSize={2.1}
          onClick={onUnwrapGift}
          emissiveTint={giftUnwrapped ? '#ff4fa3' : '#000000'}
          emissiveIntensity={giftUnwrapped ? 0.55 : 0}
          fallback={<ProceduralGift scale={1.55} unwrapped={giftUnwrapped} />}
        />
      </group>
      {!reducedMotion && (
        <Sparkles
          count={giftUnwrapped ? 75 : 40}
          scale={5.5}
          size={giftUnwrapped ? 3.2 : 2}
          speed={giftUnwrapped ? 1.1 : 0.4}
          color={giftUnwrapped ? '#ff4fa3' : '#ffd36e'}
        />
      )}
    </group>
  );
}
