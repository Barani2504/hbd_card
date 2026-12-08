import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import { easing } from 'maath';
import * as THREE from 'three';
import type { StageId } from './sceneTypes';
import { ModelWithFallback } from './ModelWithFallback';
import { HotspotAffordance } from './HotspotAffordance';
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
  const doorPivotRef = useRef<THREE.Group>(null);
  const doorAngleRef = useRef(0);
  const doorVelRef = useRef(0);

  const bulbLightRef = useRef<THREE.PointLight>(null);
  const bulbAmbientRef = useRef<THREE.PointLight>(null);
  const bulbWarmupRef = useRef(lightsOn ? 1 : 0);
  const [bulbEmissive, setBulbEmissive] = useState(lightsOn ? 1.5 : 0.15);
  const prevLightsRef = useRef(lightsOn);

  useEffect(() => {
    if (lightsOn && !prevLightsRef.current) {
      bulbWarmupRef.current = 0.01;
    } else if (!lightsOn) {
      bulbWarmupRef.current = 0;
      setBulbEmissive(0.15);
    }
    prevLightsRef.current = lightsOn;
  }, [lightsOn]);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = clock.elapsedTime;

    if (stage === 'dark-room') {
      let brightness = 0.1;
      if (lightsOn) {
        if (reducedMotion) {
          bulbWarmupRef.current = 1;
          brightness = 1;
        } else {
          bulbWarmupRef.current = Math.min(1, bulbWarmupRef.current + dt * 1.45);
          const p = bulbWarmupRef.current;
          if (p < 0.16) brightness = 0.7;
          else if (p < 0.28) brightness = 0.18;
          else if (p < 0.42) brightness = 0.85;
          else if (p < 0.54) brightness = 0.25;
          else if (p < 0.68) brightness = 0.95;
          else brightness = 0.4 + ((p - 0.68) / 0.32) * 0.6;
        }
      }
      if (bulbLightRef.current) {
        easing.damp(bulbLightRef.current, 'intensity', lightsOn ? brightness * 10 : 0.9, 0.06, dt);
      }
      if (bulbAmbientRef.current) {
        easing.damp(bulbAmbientRef.current, 'intensity', lightsOn ? brightness * 4.5 : 0.2, 0.08, dt);
      }
      const nextEmissive = lightsOn ? 0.2 + brightness * 1.4 : 0.15;
      if (Math.abs(nextEmissive - bulbEmissive) > 0.08) {
        setBulbEmissive(nextEmissive);
      }
    }

    if (stage === 'empty-room' && doorPivotRef.current) {
      const targetAngle = doorOpen ? -1.13 : 0;
      if (reducedMotion) {
        doorAngleRef.current = targetAngle;
        doorVelRef.current = 0;
      } else {
        const stiffness = 95;
        const damping = 9.5;
        const force = (targetAngle - doorAngleRef.current) * stiffness;
        doorVelRef.current = (doorVelRef.current + force * dt) * Math.exp(-damping * dt);
        doorAngleRef.current += doorVelRef.current * dt;
      }
      doorPivotRef.current.rotation.y = doorAngleRef.current;
    }

    if (ghostRef.current && !reducedMotion) {
      ghostRef.current.position.y = 0.65 + Math.sin(t * 2.1) * 0.18;
      ghostRef.current.rotation.y = Math.sin(t * 0.9) * 0.25;
    }

    if (giftRef.current && !reducedMotion) {
      giftRef.current.rotation.y = giftUnwrapped ? t * 0.45 : Math.sin(t * 0.9) * 0.18;
    }
  });

  if (stage === 'dark-room') {
    return (
      <group position={[0, -0.4, 0]}>
        <pointLight
          ref={bulbLightRef}
          position={[0, 1.4, 0.8]}
          color={lightsOn ? '#ffd98e' : '#4a3f78'}
          intensity={lightsOn ? 9 : 0.9}
          distance={12}
        />
        <pointLight
          ref={bulbAmbientRef}
          position={[0, 0.2, 2.2]}
          color="#ffe9c4"
          intensity={lightsOn ? 4 : 0.2}
          distance={16}
        />
        <mesh position={[0, 2.2, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 1.8, 8]} />
          <meshStandardMaterial color="#38304f" />
        </mesh>
        <HotspotAffordance
          label="Tap the bulb"
          ringPosition={[0, -0.1, 0]}
          active={!lightsOn}
          reducedMotion={reducedMotion}
          onTrigger={onToggleLights}
        >
          <Float speed={reducedMotion ? 0 : 1.6} floatIntensity={reducedMotion ? 0 : 0.25}>
            <ModelWithFallback
              url="/models/light-bulb.glb"
              targetSize={1.85}
              centerY
              position={[0, 0.85, 0]}
              emissiveTint={lightsOn ? '#ffcf6e' : '#2d244d'}
              emissiveIntensity={bulbEmissive}
              fallback={<ProceduralLightBulb lit={lightsOn} scale={1.15} />}
            />
          </Float>
        </HotspotAffordance>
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
        <group ref={doorPivotRef} position={[-0.97, 0.05, 0.9]}>
          <HotspotAffordance
            label="Open door"
            position={[0.62, 0, 0]}
            ringPosition={[0, 0.05, 0.4]}
            active={!doorOpen}
            reducedMotion={reducedMotion}
            onTrigger={onOpenDoor}
          >
            <ModelWithFallback
              url="/models/wooden-door.glb"
              targetSize={2.35}
              fallback={<ProceduralDoor open={doorOpen} scale={1.05} />}
            />
          </HotspotAffordance>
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
        <HotspotAffordance
          label="Return inside"
          position={[1.15, 0.05, 0.2]}
          ringPosition={[0, 0.05, 0.4]}
          active
          reducedMotion={reducedMotion}
          onTrigger={onReturnInside}
        >
          <group rotation={[0, -0.3, 0]}>
            <ModelWithFallback
              url="/models/wooden-door.glb"
              targetSize={2.45}
              fallback={<ProceduralDoor open={false} scale={1.05} />}
            />
          </group>
        </HotspotAffordance>
        {!reducedMotion && (
          <Sparkles count={30} scale={6} size={1.8} speed={0.35} color="#a78bfa" />
        )}
      </group>
    );
  }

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
      <HotspotAffordance
        label="Unwrap gift"
        ringPosition={[0, 0.08, 0.85]}
        active={!giftUnwrapped}
        reducedMotion={reducedMotion}
        onTrigger={onUnwrapGift}
      >
        <group ref={giftRef} position={[0, 0, 0]}>
          <ProceduralGift scale={1.55} unwrapped={giftUnwrapped} reducedMotion={reducedMotion} />
        </group>
      </HotspotAffordance>
      {!reducedMotion && (
        <Sparkles
          count={giftUnwrapped ? 85 : 40}
          scale={5.5}
          size={giftUnwrapped ? 3.5 : 2}
          speed={giftUnwrapped ? 1.2 : 0.4}
          color={giftUnwrapped ? '#ff4fa3' : '#ffd36e'}
        />
      )}
    </group>
  );
}
