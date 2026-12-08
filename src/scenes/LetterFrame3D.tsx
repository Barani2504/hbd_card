import { useEffect, useState } from 'react';
import { useThree } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { ProceduralCrown } from './ProceduralFallbacks';
import { ModelWithFallback } from './ModelWithFallback';

export function LetterFrame3D({
  photoUrl,
  reducedMotion,
}: {
  photoUrl: string;
  reducedMotion: boolean;
}) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const { size } = useThree();
  const isDesktop = size.width >= 768;
  // Position 3D frame in the left column on desktop and top-center window on mobile
  const framePos: [number, number, number] = isDesktop ? [-1.85, 0.25, -0.3] : [0, 0.85, -0.4];

  useEffect(() => {
    const trimmed = photoUrl.trim();
    if (!trimmed) {
      setTexture(null);
      return;
    }

    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      trimmed,
      (loaded) => {
        if (cancelled) {
          loaded.dispose();
          return;
        }
        loaded.colorSpace = THREE.SRGBColorSpace;
        setTexture(loaded);
      },
      undefined,
      () => {
        if (!cancelled) setTexture(null);
      }
    );

    return () => {
      cancelled = true;
    };
  }, [photoUrl]);

  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  if (!texture) {
    return (
      <group position={framePos}>
        <Float speed={reducedMotion ? 0 : 1.3} floatIntensity={reducedMotion ? 0 : 0.45}>
          <ModelWithFallback
            url="/models/crown.glb"
            targetSize={1.55}
            centerY
            position={[0, 0.2, 0]}
            rotation={[0.25, 0.35, 0]}
            fallback={<ProceduralCrown scale={1.05} />}
          />
        </Float>
        {!reducedMotion && (
          <Sparkles count={45} scale={6} size={2.2} speed={0.35} color="#ffd36e" />
        )}
      </group>
    );
  }

  return (
    <group position={framePos}>
      <Float speed={reducedMotion ? 0 : 1.4} floatIntensity={reducedMotion ? 0 : 0.35}>
        <group rotation={[0.05, 0.18, -0.02]}>
          {/* Gold glass frame */}
          <mesh position={[0, 0, -0.04]}>
            <boxGeometry args={[2.15, 2.55, 0.08]} />
            <meshStandardMaterial color="#f5d27a" metalness={0.82} roughness={0.22} />
          </mesh>
          {/* Photo plane */}
          <mesh position={[0, 0, 0.01]}>
            <planeGeometry args={[1.92, 2.32]} />
            <meshBasicMaterial map={texture} />
          </mesh>
        </group>
      </Float>
      {!reducedMotion && (
        <Sparkles count={35} scale={5} size={2} speed={0.35} color="#ff8fc2" />
      )}
    </group>
  );
}
