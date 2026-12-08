import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export function ProceduralCake({ scale = 1 }: { scale?: number }) {
  const tiers = useMemo(
    () => [
      { radius: 1.08, height: 0.48, y: 0.24, color: '#ff8fc2', pearls: 22 },
      { radius: 0.78, height: 0.44, y: 0.7, color: '#fff3ea', pearls: 16 },
      { radius: 0.52, height: 0.38, y: 1.11, color: '#b79bff', pearls: 12 },
    ],
    []
  );

  return (
    <group scale={scale}>
      <mesh position={[0, -0.04, 0]}>
        <cylinderGeometry args={[1.34, 1.38, 0.08, 48]} />
        <meshStandardMaterial color="#f5d27a" metalness={0.75} roughness={0.22} />
      </mesh>
      {tiers.map((t, idx) => (
        <group key={idx}>
          <mesh position={[0, t.y, 0]}>
            <cylinderGeometry args={[t.radius, t.radius, t.height, 44]} />
            <meshStandardMaterial color={t.color} roughness={0.42} />
          </mesh>
          <mesh position={[0, t.y + t.height / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[t.radius * 0.96, 0.048, 12, 44]} />
            <meshStandardMaterial color="#ffffff" roughness={0.28} />
          </mesh>
          {Array.from({ length: t.pearls }).map((_, pIdx) => {
            const angle = (pIdx / t.pearls) * Math.PI * 2;
            return (
              <mesh
                key={pIdx}
                position={[
                  Math.cos(angle) * t.radius,
                  t.y - t.height / 2 + 0.045,
                  Math.sin(angle) * t.radius,
                ]}
              >
                <sphereGeometry args={[0.038, 10, 10]} />
                <meshStandardMaterial color="#ffd36e" metalness={0.7} roughness={0.22} />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
}

export function ProceduralGift({
  scale = 1,
  unwrapped = false,
  reducedMotion = false,
}: {
  scale?: number;
  unwrapped?: boolean;
  reducedMotion?: boolean;
}) {
  const lidRef = useRef<THREE.Group>(null);
  const beamRef = useRef<THREE.Mesh>(null);
  const lidProgress = useRef(unwrapped ? 1 : 0);
  const lidVelocity = useRef(0);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const target = unwrapped ? 1 : 0;
    if (reducedMotion) {
      lidProgress.current = target;
      lidVelocity.current = 0;
    } else {
      // Spring with slight overshoot for lid pop
      const stiffness = 120;
      const damping = 12;
      const force = (target - lidProgress.current) * stiffness;
      lidVelocity.current = (lidVelocity.current + force * dt) * Math.exp(-damping * dt);
      lidProgress.current += lidVelocity.current * dt;
    }

    const p = lidProgress.current;
    if (lidRef.current) {
      lidRef.current.position.set(0, 0.92 + p * 0.55, -p * 0.42);
      lidRef.current.rotation.x = -p * 0.72;
    }
    if (beamRef.current) {
      const beamScale = Math.max(0.001, p);
      beamRef.current.visible = p > 0.02;
      beamRef.current.scale.set(beamScale, beamScale, beamScale);
    }
  });

  return (
    <group scale={scale}>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[0.9, 0.85, 0.9]} />
        <meshStandardMaterial color="#7c5cff" roughness={0.38} />
      </mesh>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[0.93, 0.87, 0.18]} />
        <meshStandardMaterial color="#ffd36e" metalness={0.35} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[0.18, 0.87, 0.93]} />
        <meshStandardMaterial color="#ffd36e" metalness={0.35} roughness={0.25} />
      </mesh>

      {/* Light beam rising from inside gift when opened */}
      <mesh ref={beamRef} position={[0, 1.45, 0]} visible={false}>
        <coneGeometry args={[0.75, 1.8, 24, 1, true]} />
        <meshBasicMaterial
          color="#ffd36e"
          transparent
          opacity={0.28}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      <group ref={lidRef} position={[0, 0.92, 0]}>
        <mesh>
          <boxGeometry args={[0.98, 0.16, 0.98]} />
          <meshStandardMaterial color="#ff4fa3" roughness={0.35} />
        </mesh>
        <mesh position={[-0.16, 0.14, 0]} rotation={[0, 0, 0.6]}>
          <torusGeometry args={[0.14, 0.04, 8, 20]} />
          <meshStandardMaterial color="#ffd36e" metalness={0.4} roughness={0.25} />
        </mesh>
        <mesh position={[0.16, 0.14, 0]} rotation={[0, 0, -0.6]}>
          <torusGeometry args={[0.14, 0.04, 8, 20]} />
          <meshStandardMaterial color="#ffd36e" metalness={0.4} roughness={0.25} />
        </mesh>
      </group>
    </group>
  );
}

export function ProceduralBalloons({ scale = 1 }: { scale?: number }) {
  const palette = ['#ff4fa3', '#7c5cff', '#ffd36e', '#55d8ff', '#8dff9f'];
  const offsets: Array<[number, number, number]> = [
    [-0.55, 0.3, 0.1],
    [0.5, 0.55, -0.15],
    [0, 0.85, 0.2],
    [-0.25, 1.1, -0.25],
    [0.35, 1.0, 0.25],
  ];

  return (
    <group scale={scale}>
      {offsets.map((pos, i) => (
        <group key={i} position={pos}>
          <mesh scale={[1, 1.2, 1]}>
            <sphereGeometry args={[0.3, 20, 20]} />
            <meshStandardMaterial
              color={palette[i % palette.length]}
              roughness={0.2}
              metalness={0.1}
            />
          </mesh>
          <mesh position={[0, -0.38, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.05, 0.09, 8]} />
            <meshStandardMaterial color={palette[i % palette.length]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

const ARCH_PALETTE = ['#ff4fa3', '#7c5cff', '#ffd36e', '#55d8ff', '#8dff9f'];

export function ProceduralBalloonArch({ scale = 1 }: { scale?: number }) {
  const items = useMemo(() => {
    const arr: Array<{ pos: [number, number, number]; r: number; color: string }> = [];
    const total = 24;
    for (let i = 0; i < total; i++) {
      const t = (i / (total - 1)) * Math.PI;
      const radius = 2.65;
      const jitter = (i % 2 === 0 ? 1 : -1) * 0.14;
      arr.push({
        pos: [
          Math.cos(t) * (radius + jitter),
          Math.sin(t) * (radius * 0.92 + jitter) + 0.1,
          (i % 3 - 1) * 0.18,
        ],
        r: 0.28 + (i % 3) * 0.04,
        color: ARCH_PALETTE[i % ARCH_PALETTE.length],
      });
    }
    return arr;
  }, []);

  return (
    <group scale={scale}>
      {items.map((b, idx) => (
        <mesh key={idx} position={b.pos}>
          <sphereGeometry args={[b.r, 18, 18]} />
          <meshStandardMaterial color={b.color} roughness={0.22} metalness={0.08} />
        </mesh>
      ))}
    </group>
  );
}

export function ProceduralLightBulb({ lit = false, scale = 1 }: { lit?: boolean; scale?: number }) {
  return (
    <group scale={scale}>
      <mesh position={[0, 0.85, 0]}>
        <cylinderGeometry args={[0.16, 0.2, 0.38, 18]} />
        <meshStandardMaterial color="#b0b8c9" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <sphereGeometry args={[0.45, 24, 24]} />
        <meshStandardMaterial
          color={lit ? '#fff4c2' : '#4a436e'}
          emissive={lit ? '#ffbe4d' : '#1b1433'}
          emissiveIntensity={lit ? 2.2 : 0.25}
          roughness={0.18}
          transparent
          opacity={0.92}
        />
      </mesh>
    </group>
  );
}

export function ProceduralDoor({ open = false, scale = 1 }: { open?: boolean; scale?: number }) {
  return (
    <group scale={scale}>
      <mesh position={[-0.7, 1.1, 0]}>
        <boxGeometry args={[0.12, 2.3, 0.2]} />
        <meshStandardMaterial color="#68432b" roughness={0.7} />
      </mesh>
      <mesh position={[0.7, 1.1, 0]}>
        <boxGeometry args={[0.12, 2.3, 0.2]} />
        <meshStandardMaterial color="#68432b" roughness={0.7} />
      </mesh>
      <mesh position={[0, 2.24, 0]}>
        <boxGeometry args={[1.52, 0.12, 0.22]} />
        <meshStandardMaterial color="#68432b" roughness={0.7} />
      </mesh>
      <group position={[-0.62, 1.08, 0]} rotation={[0, open ? -1.15 : 0, 0]}>
        <mesh position={[0.62, 0, 0]}>
          <boxGeometry args={[1.22, 2.15, 0.08]} />
          <meshStandardMaterial color="#9c6644" roughness={0.55} />
        </mesh>
        <mesh position={[1.08, 0, 0.07]}>
          <sphereGeometry args={[0.06, 12, 12]} />
          <meshStandardMaterial color="#ffd36e" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>
    </group>
  );
}

export function ProceduralGhost({ scale = 1 }: { scale?: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.position.y = Math.sin(clock.elapsedTime * 2) * 0.12;
    }
  });

  return (
    <group ref={ref} scale={scale}>
      <mesh position={[0, 0.65, 0]}>
        <capsuleGeometry args={[0.42, 0.65, 12, 24]} />
        <meshStandardMaterial
          color="#e7e4ff"
          emissive="#7c5cff"
          emissiveIntensity={0.35}
          roughness={0.3}
          transparent
          opacity={0.9}
        />
      </mesh>
      <mesh position={[-0.14, 0.85, 0.36]}>
        <sphereGeometry args={[0.06, 12, 12]} />
        <meshStandardMaterial color="#1a0b3b" />
      </mesh>
      <mesh position={[0.14, 0.85, 0.36]}>
        <sphereGeometry args={[0.06, 12, 12]} />
        <meshStandardMaterial color="#1a0b3b" />
      </mesh>
    </group>
  );
}

export function ProceduralCrown({ scale = 1 }: { scale?: number }) {
  const points = [0, 1, 2, 3, 4, 5];
  return (
    <group scale={scale}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.55, 0.06, 12, 32]} />
        <meshStandardMaterial color="#ffd36e" metalness={0.85} roughness={0.2} />
      </mesh>
      {points.map((idx) => {
        const a = (idx / points.length) * Math.PI * 2;
        return (
          <group
            key={idx}
            position={[Math.cos(a) * 0.55, 0.22, Math.sin(a) * 0.55]}
            rotation={[0, -a, 0]}
          >
            <mesh>
              <coneGeometry args={[0.09, 0.34, 8]} />
              <meshStandardMaterial color="#ffd36e" metalness={0.85} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0.2, 0]}>
              <sphereGeometry args={[0.045, 10, 10]} />
              <meshStandardMaterial
                color={idx % 2 === 0 ? '#ff4fa3' : '#55d8ff'}
                emissive={idx % 2 === 0 ? '#ff4fa3' : '#55d8ff'}
                emissiveIntensity={0.5}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
