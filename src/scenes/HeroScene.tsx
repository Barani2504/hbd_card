import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { ModelWithFallback } from './ModelWithFallback';
import {
  ProceduralBalloons,
  ProceduralCake,
  ProceduralGift,
} from './ProceduralFallbacks';

export function HeroScene({ reducedMotion }: { reducedMotion: boolean }) {
  const cakeGroupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (cakeGroupRef.current && !reducedMotion) {
      cakeGroupRef.current.rotation.y = clock.elapsedTime * 0.22;
    }
  });

  return (
    <group position={[0, -0.95, 0]}>
      <group ref={cakeGroupRef} position={[0, -0.25, 0]}>
        <ModelWithFallback
          url="/models/birthday-cake.glb"
          targetSize={1.95}
          fallback={<ProceduralCake scale={0.95} />}
        />
      </group>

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

      <Float
        speed={reducedMotion ? 0 : 1.5}
        rotationIntensity={reducedMotion ? 0 : 0.15}
        floatIntensity={reducedMotion ? 0 : 0.55}
      >
        <ModelWithFallback
          url="/models/balloons.glb"
          targetSize={1.9}
          position={[2.15, 0.5, -0.3]}
          fallback={<ProceduralBalloons scale={1.1} />}
        />
      </Float>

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

      {!reducedMotion && (
        <Sparkles count={45} scale={[7, 5, 6]} size={2.2} speed={0.4} color="#ffd36e" />
      )}
    </group>
  );
}
