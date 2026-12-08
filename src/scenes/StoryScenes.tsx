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
  const doorAngleRef = useRef(-Math.PI / 2);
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
      const closedAngle = -Math.PI / 2;
      const targetAngle = doorOpen ? closedAngle + 1.25 : closedAngle;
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
      ghostRef.current.position.y = 0.16 + Math.sin(t * 2.1) * 0.08;
      ghostRef.current.rotation.y = 0.28 + Math.sin(t * 0.9) * 0.16;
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
        <pointLight position={[0.5, 2.8, 1.5]} color="#ffe6bf" intensity={9} distance={18} />
        <pointLight position={[-3.2, 1.8, 0.3]} color="#ffd5a8" intensity={5} distance={10} />
        <ModelWithFallback
          url="/models/room-backdrop.glb"
          targetSize={10.5}
          position={[0, 0, 0]}
          fallback={
            <mesh position={[-4.85, 1.8, 0]}>
              <boxGeometry args={[0.2, 4, 8]} />
              <meshStandardMaterial color="#332659" roughness={0.85} />
            </mesh>
          }
        />

        {/* Recessed wall doorway frame & dark portal backing fitted to room wall arch */}
        <group position={[-4.85, 0.02, 0.31]}>
          {/* Solid dark hallway opening covering wall wainscoting cleanly */}
          <mesh position={[0.02, 1.72, 0]}>
            <boxGeometry args={[0.04, 3.42, 1.56]} />
            <meshStandardMaterial color="#090517" emissive="#2a1659" emissiveIntensity={doorOpen ? 0.85 : 0.2} />
          </mesh>
          {/* Jamb & lintel trim matching room doorway opening */}
          <mesh position={[0.05, 1.73, -0.8]}>
            <boxGeometry args={[0.12, 3.46, 0.08]} />
            <meshStandardMaterial color="#4a2e1d" roughness={0.7} />
          </mesh>
          <mesh position={[0.05, 1.73, 0.8]}>
            <boxGeometry args={[0.12, 3.46, 0.08]} />
            <meshStandardMaterial color="#4a2e1d" roughness={0.7} />
          </mesh>
          <mesh position={[0.05, 3.48, 0]}>
            <boxGeometry args={[0.12, 0.1, 1.68]} />
            <meshStandardMaterial color="#4a2e1d" roughness={0.7} />
          </mesh>
        </group>

        {/* New simple_wood_door.glb placed inside the wall doorway and pivoted on hinge jamb */}
        <group ref={doorPivotRef} position={[-4.79, 0.02, -0.45]} rotation={[0, -Math.PI / 2, 0]}>
          <HotspotAffordance
            label="Open door"
            position={[0.78, 0, 0]}
            ringPosition={[0, 0.08, -0.55]}
            active={!doorOpen}
            reducedMotion={reducedMotion}
            onTrigger={onOpenDoor}
          >
            <ModelWithFallback
              url="/models/wooden-door.glb"
              targetSize={3.42}
              fallback={<ProceduralDoor open={doorOpen} scale={1.25} />}
            />
          </HotspotAffordance>
        </group>
      </group>
    );
  }

  if (stage === 'hallway') {
    // Outside the room: exterior starry hallway wall + door outside + friendly ghost floating
    return (
      <group position={[0, -1.0, 0]}>
        <pointLight position={[-1.5, 2.6, 1.8]} color="#9e7bff" intensity={6.5} distance={15} />
        <pointLight position={[1.8, 1.8, 1.5]} color="#55d8ff" intensity={4} distance={12} />

        {/* Full exterior hallway corridor wall & floor outside the bedroom door */}
        <mesh position={[0, 2.45, -0.35]}>
          <boxGeometry args={[12, 5.4, 0.18]} />
          <meshStandardMaterial color="#241a4a" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.45, -0.25]}>
          <boxGeometry args={[12, 0.9, 0.04]} />
          <meshStandardMaterial color="#312462" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.92, -0.23]}>
          <boxGeometry args={[12, 0.07, 0.06]} />
          <meshStandardMaterial color="#4b3a84" roughness={0.65} />
        </mesh>
        <mesh position={[0, -0.05, 0.6]}>
          <boxGeometry args={[12, 0.12, 6.6]} />
          <meshStandardMaterial color="#171033" roughness={0.9} />
        </mesh>

        {/* Friendly ghost floating in the exterior hallway just outside the door */}
        <group ref={ghostRef} position={[-0.78, 0.16, 0.52]} rotation={[0, 0.28, 0]}>
          <ModelWithFallback
            url="/models/ghost.glb"
            targetSize={1.55}
            emissiveTint="#7c5cff"
            emissiveIntensity={0.45}
            fallback={<ProceduralGhost scale={1.05} />}
          />
        </group>

        {/* Doorway back inside the room */}
        <HotspotAffordance
          label="Return inside"
          position={[0.98, 0, 0]}
          ringPosition={[0, 0.08, 0.72]}
          pillPosition={[-0.22, 1.82, 0.35]}
          active
          reducedMotion={reducedMotion}
          onTrigger={onReturnInside}
        >
          <group position={[0, 0, -0.24]}>
            {/* Framed wooden jambs & threshold matching wooden-door dimensions */}
            <mesh position={[0, 1.43, -0.03]}>
              <boxGeometry args={[1.38, 2.86, 0.06]} />
              <meshStandardMaterial color="#0b061a" emissive="#4a2b8f" emissiveIntensity={0.3} />
            </mesh>
            <mesh position={[-0.7, 1.44, 0.03]}>
              <boxGeometry args={[0.08, 2.9, 0.1]} />
              <meshStandardMaterial color="#4a2e1d" roughness={0.7} />
            </mesh>
            <mesh position={[0.7, 1.44, 0.03]}>
              <boxGeometry args={[0.08, 2.9, 0.1]} />
              <meshStandardMaterial color="#4a2e1d" roughness={0.7} />
            </mesh>
            <mesh position={[0, 2.9, 0.03]}>
              <boxGeometry args={[1.48, 0.09, 0.1]} />
              <meshStandardMaterial color="#4a2e1d" roughness={0.7} />
            </mesh>
            <ModelWithFallback
              url="/models/wooden-door.glb"
              targetSize={2.85}
              position={[0, 0, 0.02]}
              fallback={<ProceduralDoor open={false} scale={1.08} />}
            />
          </group>
        </HotspotAffordance>

        {!reducedMotion && (
          <Sparkles count={30} scale={6} size={1.8} speed={0.35} color="#a78bfa" />
        )}
      </group>
    );
  }

  // Chapter 4 (gift): back INSIDE the room with the door closed & locked behind you + gift on floor
  return (
    <group position={[0, -1.0, 0]}>
      <pointLight position={[0.5, 3.0, 1.8]} color="#ffe6bf" intensity={9} distance={18} />
      <pointLight
        position={[0, 2.8, 2.2]}
        color={giftUnwrapped ? '#ff84c1' : '#ffd36e'}
        intensity={giftUnwrapped ? 9 : 6}
        distance={14}
      />

      <ModelWithFallback
        url="/models/room-backdrop.glb"
        targetSize={10.5}
        position={[0, 0, 0]}
        fallback={
          <mesh position={[0, 1.6, -2]}>
            <boxGeometry args={[7.5, 4, 0.2]} />
            <meshStandardMaterial color="#332659" roughness={0.85} />
          </mesh>
        }
      />

      {/* Door closed & locked in the left wall */}
      <group position={[-4.85, 0.02, 0.31]}>
        <mesh position={[0.02, 1.72, 0]}>
          <boxGeometry args={[0.04, 3.42, 1.56]} />
          <meshStandardMaterial color="#090517" />
        </mesh>
        <mesh position={[0.05, 1.73, -0.8]}>
          <boxGeometry args={[0.12, 3.46, 0.08]} />
          <meshStandardMaterial color="#4a2e1d" roughness={0.7} />
        </mesh>
        <mesh position={[0.05, 1.73, 0.8]}>
          <boxGeometry args={[0.12, 3.46, 0.08]} />
          <meshStandardMaterial color="#4a2e1d" roughness={0.7} />
        </mesh>
        <mesh position={[0.05, 3.48, 0]}>
          <boxGeometry args={[0.12, 0.1, 1.68]} />
          <meshStandardMaterial color="#4a2e1d" roughness={0.7} />
        </mesh>
      </group>
      <group position={[-4.79, 0.02, -0.45]} rotation={[0, -Math.PI / 2, 0]}>
        <group position={[0.78, 0, 0]}>
          <ModelWithFallback
            url="/models/wooden-door.glb"
            targetSize={3.42}
            fallback={<ProceduralDoor open={false} scale={1.25} />}
          />
          {/* Gold deadbolt lock indicator on closed door */}
          <mesh position={[0.56, 1.55, 0.08]}>
            <boxGeometry args={[0.14, 0.18, 0.06]} />
            <meshStandardMaterial color="#ffd36e" emissive="#ffd36e" emissiveIntensity={0.65} metalness={0.8} roughness={0.2} />
          </mesh>
        </group>
      </group>

      {/* Gift sitting cleanly on the bedroom floor */}
      <group position={[0, 0.02, 0.35]}>
        <mesh position={[0, 0.04, 0]}>
          <cylinderGeometry args={[1.35, 1.48, 0.08, 48]} />
          <meshStandardMaterial color="#3c266e" metalness={0.65} roughness={0.3} />
        </mesh>
        <HotspotAffordance
          label="Unwrap gift"
          ringPosition={[0, 0.08, 0.95]}
          active={!giftUnwrapped}
          reducedMotion={reducedMotion}
          onTrigger={onUnwrapGift}
        >
          <group ref={giftRef} position={[0, 0.08, 0]}>
            <ProceduralGift scale={1.35} unwrapped={giftUnwrapped} reducedMotion={reducedMotion} />
          </group>
        </HotspotAffordance>
      </group>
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
