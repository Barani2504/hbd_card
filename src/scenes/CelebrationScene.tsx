import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { ModelWithFallback } from './ModelWithFallback';
import { HotspotAffordance } from './HotspotAffordance';
import { useBirthdayPhotoTexture } from './BirthdayPhotoTexture';
import {
  ProceduralBalloonArch,
  ProceduralBalloons,
  ProceduralCake,
  ProceduralCrown,
  ProceduralDoor,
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

interface SmokeWisp {
  active: boolean;
  life: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
}

export function CelebrationScene({
  flamesLit,
  burstSignal,
  micLevel,
  photoUrl = '',
  reducedMotion,
  showCrown = true,
  onBlowTap,
}: {
  flamesLit: boolean;
  burstSignal: number;
  micLevel: number;
  photoUrl?: string;
  reducedMotion: boolean;
  showCrown?: boolean;
  onBlowTap: () => void;
}) {
  const cakeGroupRef = useRef<THREE.Group>(null);
  const photoTexture = useBirthdayPhotoTexture(photoUrl);
  const flameRefs = useRef<Array<THREE.Sprite | null>>([]);
  const flameLightRef = useRef<THREE.PointLight>(null);
  const haloRingRef = useRef<THREE.Mesh>(null);
  const confettiRef = useRef<THREE.InstancedMesh>(null);
  const smokeRef = useRef<THREE.InstancedMesh>(null);
  const litElapsedRef = useRef(0);
  const prevFlamesRef = useRef(flamesLit);

  const flameTex = useMemo(() => createFlameTexture(), []);
  useEffect(() => () => flameTex.dispose(), [flameTex]);

  const candlePositions = useMemo<Array<[number, number, number]>>(() => {
    const pts: Array<[number, number, number]> = [];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      pts.push([Math.cos(a) * 0.22, 0.58, Math.sin(a) * 0.22]);
    }
    return pts;
  }, []);

  const candleColors = ['#ff6fb1', '#55d8ff', '#ffd36e', '#8dff9f', '#b79bff'];

  // Smoke wisps pool (25 puffs across 5 candles)
  const smokeCount = 25;
  const smokeWisps = useMemo<SmokeWisp[]>(
    () =>
      Array.from({ length: smokeCount }, () => ({
        active: false,
        life: 0,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
      })),
    []
  );

  // Trigger sequential candle lighting or smoke wisps on blow-out
  useEffect(() => {
    if (flamesLit) {
      litElapsedRef.current = 0;
    } else if (prevFlamesRef.current && !flamesLit) {
      smokeWisps.forEach((w, idx) => {
        const c = candlePositions[idx % candlePositions.length];
        w.active = true;
        w.life = 0;
        w.pos.set(c[0], c[1] + 0.42, c[2]);
        w.vel.set((Math.random() - 0.5) * 0.18, 0.7 + Math.random() * 0.4, (Math.random() - 0.5) * 0.18);
      });
    }
    prevFlamesRef.current = flamesLit;
  }, [flamesLit, candlePositions, smokeWisps]);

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
    // Alternate between cake firework fountain & higher celebratory bursts
    particles.forEach((p, idx) => {
      p.active = true;
      const isHighBurst = idx % 3 === 0;
      p.pos.set(
        isHighBurst ? (Math.random() - 0.5) * 3.2 : (Math.random() - 0.5) * 1.2,
        isHighBurst ? 2.6 : 1.6,
        (Math.random() - 0.5) * 1.2
      );
      const angle = Math.random() * Math.PI * 2;
      const force = 1.6 + Math.random() * 4.8;
      p.vel.set(Math.cos(angle) * force, 4.5 + Math.random() * 6.0, Math.sin(angle) * force * 0.7);
    });
  }, [burstSignal, particles]);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = clock.elapsedTime;

    if (flamesLit) {
      litElapsedRef.current += dt;
    }

    // Staggered candle lighting one by one
    flameRefs.current.forEach((sprite, i) => {
      if (!sprite) return;
      const igniteDelay = reducedMotion ? 0 : i * 0.16;
      const lit = flamesLit && litElapsedRef.current >= igniteDelay;
      sprite.visible = lit;
      if (lit) {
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

    // Mic-level radial glow halo ring around the cake
    if (haloRingRef.current) {
      const mat = haloRingRef.current.material as THREE.MeshBasicMaterial;
      const targetScale = 1 + micLevel * 0.45;
      haloRingRef.current.scale.set(targetScale, targetScale, 1);
      mat.opacity = flamesLit ? 0.12 + micLevel * 0.75 : 0.05;
    }

    // Smoke wisps animation
    if (smokeRef.current) {
      for (let i = 0; i < smokeCount; i++) {
        const w = smokeWisps[i];
        if (!w.active) {
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          smokeRef.current.setMatrixAt(i, dummy.matrix);
          continue;
        }
        w.life += dt;
        if (w.life > 1.8) {
          w.active = false;
        }
        w.pos.addScaledVector(w.vel, dt);
        const s = Math.sin((w.life / 1.8) * Math.PI) * 0.16;
        dummy.position.copy(w.pos);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(Math.max(0, s));
        dummy.updateMatrix();
        smokeRef.current.setMatrixAt(i, dummy.matrix);
      }
      smokeRef.current.instanceMatrix.needsUpdate = true;
    }

    // Confetti & firework physics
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
      {/* Enclosing room fixed in world space so all celebration models sit and rotate together inside it */}
      <ModelWithFallback
        url="/models/room-backdrop.glb"
        targetSize={12.0}
        position={[0, -0.18, -1.6]}
        fallback={
          <mesh position={[0, 1.8, -3.5]}>
            <boxGeometry args={[9.5, 4.8, 0.25]} />
            <meshStandardMaterial color="#2a1d4d" roughness={0.85} />
          </mesh>
        }
      />

      {/* Closed & locked wooden door fitted inside the left wall doorway of the celebration room */}
      <group position={[-5.54, -0.16, -1.25]}>
        <mesh position={[0.02, 1.96, 0]}>
          <boxGeometry args={[0.04, 3.9, 1.78]} />
          <meshStandardMaterial color="#090517" />
        </mesh>
        <mesh position={[0.05, 1.97, -0.92]}>
          <boxGeometry args={[0.12, 3.94, 0.09]} />
          <meshStandardMaterial color="#4a2e1d" roughness={0.7} />
        </mesh>
        <mesh position={[0.05, 1.97, 0.92]}>
          <boxGeometry args={[0.12, 3.94, 0.09]} />
          <meshStandardMaterial color="#4a2e1d" roughness={0.7} />
        </mesh>
        <mesh position={[0.05, 3.96, 0]}>
          <boxGeometry args={[0.12, 0.12, 1.92]} />
          <meshStandardMaterial color="#4a2e1d" roughness={0.7} />
        </mesh>
      </group>
      <group position={[-5.47, -0.16, -2.11]} rotation={[0, -Math.PI / 2, 0]}>
        <group position={[0.89, 0, 0]}>
          <ModelWithFallback
            url="/models/wooden-door.glb"
            targetSize={3.9}
            fallback={<ProceduralDoor open={false} scale={1.35} />}
          />
        </group>
      </group>

      {/* Warm interior room lighting */}
      <pointLight position={[0, 3.2, 2.0]} color="#fff1dc" intensity={10} distance={18} />
      <pointLight position={[-2.6, 2.2, 0.4]} color="#ffb8e1" intensity={5} distance={14} />

      <pointLight
        ref={flameLightRef}
        position={[0, 2.1, 0.6]}
        color="#ffbe55"
        intensity={flamesLit ? 4.5 : 0}
        distance={10}
      />

      {/* Balloon arch anchored neatly behind the cake inside the room */}
      <group position={[0, 0.08, -1.25]}>
        <ProceduralBalloonArch scale={0.8} />
      </group>

      {/* Cream & gold round pedestal lifting the cake cleanly into view above bottom controls */}
      <group position={[0, -0.16, 0.45]}>
        <mesh position={[0, 0.18, 0]}>
          <cylinderGeometry args={[0.92, 1.0, 0.36, 36]} />
          <meshStandardMaterial color="#fdf4ff" roughness={0.35} metalness={0.1} />
        </mesh>
        <mesh position={[0, 0.37, 0]}>
          <cylinderGeometry args={[0.96, 0.96, 0.04, 36]} />
          <meshStandardMaterial color="#ffd36e" roughness={0.25} metalness={0.75} />
        </mesh>
      </group>

      {/* Mic-responsive glow halo ring around the pedestal */}
      <mesh ref={haloRingRef} position={[0, -0.13, 0.45]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.18, 1.4, 48]} />
        <meshBasicMaterial
          color="#55d8ff"
          transparent
          opacity={0.14}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      <HotspotAffordance
        label="Tap cake"
        ringPosition={[0, -0.1, 1.4]}
        pillPosition={[1.05, 0.32, 0.5]}
        active={flamesLit}
        reducedMotion={reducedMotion}
        onTrigger={onBlowTap}
      >
        <group ref={cakeGroupRef} position={[0, 0.22, 0.45]}>
          <ModelWithFallback
            url="/models/celebration-cake.glb"
            targetSize={2.25}
            fallback={<ProceduralCake scale={0.96} />}
          />

          {candlePositions.map((pos, idx) => (
            <group key={idx} position={pos}>
              <mesh position={[0, 0.14, 0]}>
                <cylinderGeometry args={[0.034, 0.034, 0.3, 12]} />
                <meshStandardMaterial color={candleColors[idx]} roughness={0.35} />
              </mesh>
              <sprite
                ref={(el) => {
                  flameRefs.current[idx] = el;
                }}
                position={[0, 0.4, 0]}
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
      </HotspotAffordance>

      {/* Standing gold photo frame with Birthday People photo inside the room */}
      <group position={[2.25, -0.16, 0.1]} rotation={[0, -0.42, 0]}>
        {/* Easel base & rear leg */}
        <mesh position={[0, 0.85, -0.22]} rotation={[0.24, 0, 0]}>
          <boxGeometry args={[0.1, 1.65, 0.08]} />
          <meshStandardMaterial color="#c89d4c" metalness={0.75} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.05, 0]}>
          <cylinderGeometry args={[0.55, 0.62, 0.1, 24]} />
          <meshStandardMaterial color="#f5e9ff" roughness={0.4} />
        </mesh>
        {/* Ornate gold photo frame */}
        <group position={[0, 1.02, 0.04]} rotation={[-0.08, 0, 0]}>
          <mesh position={[0, 0, -0.04]}>
            <boxGeometry args={[1.3, 1.58, 0.08]} />
            <meshStandardMaterial color="#f3cc6d" metalness={0.82} roughness={0.22} />
          </mesh>
          {/* Inner cream mat */}
          <mesh position={[0, 0, 0.005]}>
            <planeGeometry args={[1.16, 1.44]} />
            <meshStandardMaterial color="#fff9f4" roughness={0.6} />
          </mesh>
          {/* Birthday People photo */}
          <mesh position={[0, 0, 0.012]}>
            <planeGeometry args={[1.06, 1.32]} />
            <meshBasicMaterial map={photoTexture} />
          </mesh>
        </group>
      </group>

      {/* Smoke wisps */}
      <instancedMesh ref={smokeRef} args={[undefined, undefined, smokeCount]} frustumCulled={false}>
        <sphereGeometry args={[0.6, 10, 10]} />
        <meshBasicMaterial color="#e6e0f8" transparent opacity={0.42} depthWrite={false} />
      </instancedMesh>

      {/* Heart balloons grounded neatly on the left inside the room */}
      <ModelWithFallback
        url="/models/air-balloons.glb"
        targetSize={1.65}
        position={[-2.55, 0.48, -0.35]}
        fallback={<ProceduralBalloons scale={0.95} />}
      />

      {/* Crown placed neatly on a velvet cushion pedestal inside the room */}
      {showCrown && (
        <group position={[-1.9, -0.16, 0.65]}>
          <mesh position={[0, 0.18, 0]}>
            <cylinderGeometry args={[0.48, 0.54, 0.36, 28]} />
            <meshStandardMaterial color="#4f2a8c" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.37, 0]}>
            <cylinderGeometry args={[0.5, 0.5, 0.04, 28]} />
            <meshStandardMaterial color="#ffd36e" metalness={0.75} roughness={0.25} />
          </mesh>
          <ModelWithFallback
            url="/models/crown.glb"
            targetSize={0.85}
            position={[0, 0.39, 0]}
            rotation={[0.08, 0.35, 0]}
            fallback={<ProceduralCrown scale={0.75} />}
          />
        </group>
      )}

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
