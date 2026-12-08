import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { easing } from 'maath';
import * as THREE from 'three';
import { CRITICAL_MODEL_URLS, MODEL_ASSETS } from '../config/assets.manifest';
import type { StageId } from './sceneTypes';

useGLTF.setDecoderPath('/draco/');

// Preload critical hero assets immediately on canvas chunk load
export function preloadCriticalModels() {
  for (const url of CRITICAL_MODEL_URLS) {
    useGLTF.preload(url);
  }
}

export function preloadModelsForStage(stage: StageId) {
  const schedule =
    typeof window !== 'undefined' && 'requestIdleCallback' in window
      ? (cb: () => void) => window.requestIdleCallback(cb, { timeout: 1500 })
      : (cb: () => void) => window.setTimeout(cb, 250);

  schedule(() => {
    for (const asset of MODEL_ASSETS) {
      if (asset.preloadForStages?.includes(stage)) {
        useGLTF.preload(asset.url);
      }
    }
  });
}

interface ErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ModelErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function NormalizedGlb({
  url,
  targetSize = 2,
  centerY = false,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  onClick,
  emissiveTint,
  emissiveIntensity = 0,
}: {
  url: string;
  targetSize?: number;
  centerY?: boolean;
  position?: [number, number, number];
  rotation?: [number, number, number];
  onClick?: () => void;
  emissiveTint?: string;
  emissiveIntensity?: number;
}) {
  const gltf = useGLTF(url);
  const scaleGroupRef = useRef<THREE.Group>(null);
  const clonedMaterialsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const targetColorRef = useRef(new THREE.Color(emissiveTint || '#000000'));
  const targetIntensityRef = useRef(emissiveIntensity);

  targetColorRef.current.set(emissiveTint || '#000000');
  targetIntensityRef.current = emissiveIntensity;

  // Clone scene & materials ONCE per url/targetSize/centerY — never rebuild on emissive toggles
  const normalized = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const scaleFactor = targetSize / maxDim;

    clone.scale.setScalar(scaleFactor);
    clone.position.set(
      -center.x * scaleFactor,
      centerY ? -center.y * scaleFactor : -box.min.y * scaleFactor,
      -center.z * scaleFactor
    );

    const mats: THREE.MeshStandardMaterial[] = [];
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh && mesh.material) {
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((m) => {
            const c = m.clone() as THREE.MeshStandardMaterial;
            mats.push(c);
            return c;
          });
        } else {
          const c = mesh.material.clone() as THREE.MeshStandardMaterial;
          mats.push(c);
          mesh.material = c;
        }
      }
    });
    clonedMaterialsRef.current = mats;
    return clone;
  }, [gltf.scene, targetSize, centerY]);

  // Dispose ONLY cloned materials we created — never shared glTF cache geometries or textures
  useEffect(() => {
    const mats = clonedMaterialsRef.current;
    return () => {
      for (const m of mats) {
        m.dispose();
      }
    };
  }, [normalized]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (scaleGroupRef.current) {
      easing.damp3(scaleGroupRef.current.scale, [1, 1, 1], 0.18, dt);
    }
    for (const mat of clonedMaterialsRef.current) {
      if (mat.emissive) {
        mat.emissive.lerp(targetColorRef.current, Math.min(1, dt * 10));
        mat.emissiveIntensity += (targetIntensityRef.current - mat.emissiveIntensity) * Math.min(1, dt * 10);
      }
    }
  });

  return (
    <group
      position={position}
      rotation={rotation}
      onClick={(e) => {
        if (onClick) {
          e.stopPropagation();
          onClick();
        }
      }}
    >
      <group ref={scaleGroupRef} scale={[0.01, 0.01, 0.01]}>
        <primitive object={normalized} />
      </group>
    </group>
  );
}

export function ModelWithFallback({
  url,
  fallback,
  targetSize = 2,
  centerY = false,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  onClick,
  emissiveTint,
  emissiveIntensity,
}: {
  url: string;
  fallback: ReactNode;
  targetSize?: number;
  centerY?: boolean;
  position?: [number, number, number];
  rotation?: [number, number, number];
  onClick?: () => void;
  emissiveTint?: string;
  emissiveIntensity?: number;
}) {
  return (
    <ModelErrorBoundary
      fallback={
        <group position={position} rotation={rotation} onClick={onClick}>
          {fallback}
        </group>
      }
    >
      <Suspense
        fallback={
          <group position={position} rotation={rotation}>
            {fallback}
          </group>
        }
      >
        <NormalizedGlb
          url={url}
          targetSize={targetSize}
          centerY={centerY}
          position={position}
          rotation={rotation}
          onClick={onClick}
          emissiveTint={emissiveTint}
          emissiveIntensity={emissiveIntensity}
        />
      </Suspense>
    </ModelErrorBoundary>
  );
}
