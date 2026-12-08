import { Component, Suspense, useEffect, useMemo, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

// Decode Draco-compressed .glb models locally (offline PWA compatible)
useGLTF.setDecoderPath('/draco/');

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

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        const std = mat as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.normalMap?.dispose();
        std.roughnessMap?.dispose();
        std.metalnessMap?.dispose();
        std.emissiveMap?.dispose();
        mat.dispose();
      }
    }
  });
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

    if (emissiveTint) {
      clone.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (mesh.isMesh && mesh.material) {
          const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
          mat.emissive = new THREE.Color(emissiveTint);
          mat.emissiveIntensity = emissiveIntensity;
          mesh.material = mat;
        }
      });
    }

    return clone;
  }, [gltf.scene, targetSize, centerY, emissiveTint, emissiveIntensity]);

  useEffect(() => {
    return () => {
      disposeObject3D(normalized);
    };
  }, [normalized]);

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
      <primitive object={normalized} />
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
