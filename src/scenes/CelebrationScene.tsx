import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { ModelWithFallback } from './ModelWithFallback';
import {
  ProceduralBalloons,
  ProceduralCake,
  ProceduralCrown,
} from './ProceduralFallbacks';

function createFlameTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 72, 2, 64, 64, 58);
  grad.addColorStop(0, 'rgba(255, 255, 240, 1)');
  grad.addColorStop(0.25, 'rgba(255, 210, 90, 0.95)');
  grad.addColorStop(0.6, 'rgba(255, 110, 40, 0.45)');
  grad.addColorStop(1, 'rgba(255, 70, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

interface ConfettiParticle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Vector3;
  scale: number;
}

export function CelebrationScene({
  flamesLit,
  burstSignal,
  reducedMotion,
  showCrown = true,
  onBlowTap,
}: {
  flamesLit: boolean;
  burstSignal: number;
  reducedMotion: boolean;
  showCrown?: boolean;
  onBlowTap?: () => void;
}) {
  const cakeGroupRef = useRef<THREE.Group>(null);
  const flameRefs = useRef<Array<THREE.Sprite | null>>([]);
  const flameLightRef = useRef<THREE.PointLight>(null);
  const confettiRef = useRef<THREE.InstancedMesh>(null);

  const flameTex = useMemo(() => createFlameTexture(), []);
  useEffect(() => () => flameTex.dispose(), [flameTex]);

  const candlePositions = useMemo<Array<[number, number, number]>>(() => {
    const pts: Array<[number, number, number]> = [];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      pts.push([Math.cos(a) * 0.28, 1.32, Math.sin(a) * 0.28]);
    }
    return pts;
  }, []);

  const candleColors = ['#ff6fb1', '#55d8ff', '#ffd36e', '#8dff9f', '#b79bff'];

  // Confetti instanced state
  const count = reducedMotion ? 40 : 180;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const particles = useMemo<ConfettiParticle[]>(
    () =>
      Array.from({ length: count }, () => ({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        rot: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        scale: 0.6 + Math.random() * 0.65,
      })),
    [count]
  );

  useEffect(() => {
    if (confettiRef.current) {
      const palette = ['#ff4fa3', '#7c5cff', '#ffd36e', '#55d8ff', '#8dff9f', '#ffffff'];
      for (let i = 0; i < count; i++) {
        confettiRef.current.setColorAt(i, new THREE.Color(palette[i % palette.length]));
      }
      if (confettiRef.current.instanceColor) {
        confettiRef.current.instanceColor.needsUpdate = true;
      }
    }
  }, [count]);

  useEffect(() => {
    if (burstSignal === 0) return;
    particles.forEach((p) => {
      p.active = true;
      p.pos.set((Math.random() - 0.5) * 1.4, 1.7, (Math.random() - 0.5) * 1.4);
      const angle = Math.random() * Math.PI * 2;
      const force = 1.6 + Math.random() * 4.5;
      p.vel.set(Math.cos(angle) * force, 4.5 + Math.random() * 5.5, Math.sin(angle) * force * 0.7);
    });
  }, [burstSignal, particles]);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = clock.elapsedTime;

    if (cakeGroupRef.current && !reducedMotion) {
      cakeGroupRef.current.rotation.y = t * 0.18;
    }

    flameRefs.current.forEach((sprite, i) => {
      if (!sprite) return;
      sprite.visible = flamesLit;
      if (flamesLit) {
        const flicker = reducedMotion
          ? 1
          : 1 + Math.sin(t * 14 + i * 2) * 0.09 + Math.sin(t * 23 + i) * 0.05;
        sprite.scale.set(0.36 * flicker, 0.62 * flicker, 1);
      }
    });

    if (flameLightRef.current) {
      const targetIntensity = flamesLit ? 4.5 : 0;
      flameLightRef.current.intensity += (targetIntensity - flameLightRef.current.intensity) * 0.12;
    }

    if (confettiRef.current) {
      for (let i = 0; i < count; i++) {
        const p = particles[i];
        if (!p.active) {
          if (!reducedMotion && !flamesLit && Math.random() < dt * 2.5) {
            p.active = true;
            p.pos.set((Math.random() - 0.5) * 9, 5.5 + Math.random() * 2, (Math.random() - 0.5) * 4);
            p.vel.set((Math.random() - 0.5) * 0.8, -1.2, 0);
          } else {
            dummy.scale.set(0, 0, 0);
            dummy.updateMatrix();
            confettiRef.current.setMatrixAt(i, dummy.matrix);
            continue;
          }
        }
        p.vel.y = Math.max(p.vel.y - 8.5 * dt, -2.5);
        p.vel.x *= 1 - dt * 0.55;
        p.vel.z *= 1 - dt * 0.55;
        p.pos.addScaledVector(p.vel, dt);
        if (p.pos.y < -2.4) p.active = false;
        dummy.position.copy(p.pos);
        dummy.rotation.set(p.rot.x * t, p.rot.y * t, p.rot.z * t);
        dummy.scale.setScalar(p.scale);
        dummy.updateMatrix();
        confettiRef.current.setMatrixAt(i, dummy.matrix);
      }
      confettiRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group position={[0, -0.85, 0]}>
      <pointLight
        ref={flameLightRef}
        position={[0, 2.2, 0.5]}
        color="#ffbe55"
        intensity={flamesLit ? 4.5 : 0}
        distance={10}
      />

      {/* Balloon arch backdrop */}
      <ModelWithFallback
        url="/models/balloon-arch.glb"
        targetSize={5.4}
        position={[0, -0.5, -2.9]}
        fallback={<ProceduralBalloons scale={1.4} />}
      />

      {/* Main Cake + Candles */}
      <group ref={cakeGroupRef} position={[0, -0.15, 0]} onClick={onBlowTap}>
        <ProceduralCake scale={1.02} />

        {candlePositions.map((pos, idx) => (
          <group key={idx} position={pos}>
            <mesh position={[0, 0.16, 0]}>
              <cylinderGeometry args={[0.038, 0.038, 0.34, 12]} />
              <meshStandardMaterial color={candleColors[idx]} roughness={0.35} />
            </mesh>
            <sprite
              ref={(el) => {
                flameRefs.current[idx] = el;
              }}
              position={[0, 0.44, 0]}
            >
              <spriteMaterial
                map={flameTex}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                transparent
              />
            </sprite>
          </group>
        ))}
      </group>

      {/* Floating Balloons */}
      <Float speed={reducedMotion ? 0 : 1.5} floatIntensity={reducedMotion ? 0 : 0.45}>
        <ModelWithFallback
          url="/models/balloons.glb"
          targetSize={1.85}
          position={[-2.35, 0.65, -0.3]}
          fallback={<ProceduralBalloons scale={1} />}
        />
      </Float>

      {/* Birthday Tiara / Crown */}
      {showCrown && (
        <Float speed={reducedMotion ? 0 : 1.8} floatIntensity={reducedMotion ? 0 : 0.35}>
          <ModelWithFallback
            url="/models/crown.glb"
            targetSize={1.0}
            position={[2.05, 0.9, 0.2]}
            rotation={[0.22, -0.45, 0.1]}
            fallback={<ProceduralCrown scale={0.9} />}
          />
        </Float>
      )}

      {/* Instanced 3D Confetti */}
      <instancedMesh ref={confettiRef} args={[undefined, undefined, count]} frustumCulled={false}>
        <planeGeometry args={[0.11, 0.19]} />
        <meshBasicMaterial side={THREE.DoubleSide} />
      </instancedMesh>

      {!reducedMotion && (
        <Sparkles count={40} scale={[7, 5, 6]} size={2.2} speed={0.45} color="#ff8fc2" />
      )}
    </group>
  );
}
