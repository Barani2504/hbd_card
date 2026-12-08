import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import { easing } from 'maath';
import * as THREE from 'three';
import { ModelWithFallback } from './ModelWithFallback';
import {
  ProceduralBalloons,
  ProceduralCake,
  ProceduralGift,
} from './ProceduralFallbacks';

export function HeroScene({
  reducedMotion,
  gatePassed,
}: {
  reducedMotion: boolean;
  gatePassed: boolean;
}) {
  const cakeGroupRef = useRef<THREE.Group>(null);
  const giftGroupRef = useRef<THREE.Group>(null);
  const balloonsARef = useRef<THREE.Group>(null);
  const balloonsBRef = useRef<THREE.Group>(null);
  const enterTimeRef = useRef(0);

  useEffect(() => {
    if (gatePassed) {
      enterTimeRef.current = 0;
    }
  }, [gatePassed]);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (gatePassed) enterTimeRef.current += dt;
    const elapsed = enterTimeRef.current;

    if (cakeGroupRef.current) {
      if (!reducedMotion) cakeGroupRef.current.rotation.y = clock.elapsedTime * 0.22;
      const target = gatePassed || reducedMotion ? 1 : 0.72;
      easing.damp3(cakeGroupRef.current.scale, [target, target, target], 0.22, dt);
    }
    if (giftGroupRef.current) {
      const ready = gatePassed && elapsed > 0.12;
      const target = ready || reducedMotion ? 1 : 0.01;
      easing.damp3(giftGroupRef.current.scale, [target, target, target], 0.24, dt);
    }
    if (balloonsARef.current) {
      const ready = gatePassed && elapsed > 0.22;
      const target = ready || reducedMotion ? 1 : 0.01;
      easing.damp3(balloonsARef.current.scale, [target, target, target], 0.24, dt);
    }
    if (balloonsBRef.current) {
      const ready = gatePassed && elapsed > 0.32;
      const target = ready || reducedMotion ? 1 : 0.01;
      easing.damp3(balloonsBRef.current.scale, [target, target, target], 0.26, dt);
    }
  });

  return (
    <group position={[0, -0.95, 0]}>
      <group ref={cakeGroupRef} position={[0, -0.1, 0]}>
        <ModelWithFallback
          url="/models/celebration-cake.glb"
          targetSize={2.4}
          fallback={<ProceduralCake scale={0.98} />}
        />
      </group>

      <group ref={giftGroupRef}>
        <Float
          speed={reducedMotion ? 0 : 1.8}
          rotationIntensity={reducedMotion ? 0 : 0.25}
          floatIntensity={reducedMotion ? 0 : 0.45}
        >
          <ModelWithFallback
            url="/models/gift-box.glb"
            targetSize={1.1}
            position={[-2.15, -0.05, 0.6]}
            rotation={[0, 0.45, 0]}
            fallback={<ProceduralGift scale={0.95} />}
          />
        </Float>
      </group>

      <group ref={balloonsARef}>
        <Float
          speed={reducedMotion ? 0 : 1.5}
          rotationIntensity={reducedMotion ? 0 : 0.15}
          floatIntensity={reducedMotion ? 0 : 0.55}
        >
          <group position={[2.15, 0.5, -0.3]}>
            <ProceduralBalloons scale={1.1} />
          </group>
        </Float>
      </group>

      <group ref={balloonsBRef}>
        <Float
          speed={reducedMotion ? 0 : 1.2}
          rotationIntensity={reducedMotion ? 0 : 0.1}
          floatIntensity={reducedMotion ? 0 : 0.4}
        >
          <ModelWithFallback
            url="/models/air-balloons.glb"
            targetSize={1.45}
            position={[-2.4, 1.35, -1.8]}
            fallback={<ProceduralBalloons scale={0.85} />}
          />
        </Float>
      </group>

      {!reducedMotion && (
        <Sparkles count={45} scale={[7, 5, 6]} size={2.2} speed={0.4} color="#ffd36e" />
      )}
    </group>
  );
}
