import { useRef, useState, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, useCursor } from '@react-three/drei';
import { easing } from 'maath';
import * as THREE from 'three';

export function HotspotAffordance({
  label,
  position = [0, 0, 0],
  ringPosition = [0, 0.08, 0],
  pillPosition,
  active = true,
  reducedMotion = false,
  onTrigger,
  children,
}: {
  label: string;
  position?: [number, number, number];
  ringPosition?: [number, number, number];
  pillPosition?: [number, number, number];
  active?: boolean;
  reducedMotion?: boolean;
  onTrigger: () => void;
  children: ReactNode;
}) {
  const [hovered, setHovered] = useState(false);
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useCursor(hovered && active);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (groupRef.current) {
      const targetScale = hovered && active && !reducedMotion ? 1.05 : 1;
      easing.damp3(groupRef.current.scale, [targetScale, targetScale, targetScale], 0.14, dt);
    }
    if (ringRef.current && active) {
      const pulse = reducedMotion ? 1 : 1 + Math.sin(clock.elapsedTime * 3.2) * 0.14;
      ringRef.current.scale.set(pulse, pulse, 1);
    }
  });

  return (
    <group
      ref={groupRef}
      position={position}
      onPointerOver={(e) => {
        if (active) {
          e.stopPropagation();
          setHovered(true);
        }
      }}
      onPointerOut={() => setHovered(false)}
      onClick={(e) => {
        if (active) {
          e.stopPropagation();
          onTrigger();
        }
      }}
    >
      {children}

      {active && (
        <>
          <mesh ref={ringRef} position={ringPosition} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.55, 0.68, 32]} />
            <meshBasicMaterial
              color={hovered ? '#ff4fa3' : '#ffd36e'}
              transparent
              opacity={hovered ? 0.85 : 0.45}
              side={THREE.DoubleSide}
            />
          </mesh>
          <Html
            position={pillPosition ?? [ringPosition[0], ringPosition[1] + 1.15, ringPosition[2]]}
            center
            distanceFactor={8}
            zIndexRange={[15, 11]}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onTrigger();
              }}
              className="glass-pill pointer-events-auto whitespace-nowrap px-3 py-1 text-[11px] font-semibold text-[var(--fg)] shadow-md transition hover:scale-105"
            >
              {label}
            </button>
          </Html>
        </>
      )}
    </group>
  );
}
