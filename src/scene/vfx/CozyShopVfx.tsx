import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getEffectiveShopDimensions } from '../../config/shopDimensions';
import { createPetalGeometry } from '../../engine/proceduralGeometry';
import { getSoftPuffTexture } from '../../engine/proceduralTextures';
import { FLOOR2_ELEVATION } from '../../engine/spatialNavigation';
import { useGameConfigStore } from '../../stores/useGameConfigStore';
import { useLayoutStore } from '../../stores/useLayoutStore';
import { useSceneStore } from '../../stores/useSceneStore';
import { useVfxStore } from '../../stores/useVfxStore';

const DRIFT_PETAL_GEOM = createPetalGeometry({
  length: 0.048,
  width: 0.032,
  cup: 0.008,
  curl: -0.006,
  widthSegments: 3,
  lengthSegments: 4,
});

interface PetalParticle {
  x: number;
  y: number;
  z: number;
  speedY: number;
  phase: number;
  radius: number;
  color: string;
}

interface BurstParticle {
  active: boolean;
  life: number;
  maxLife: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
}

/**
 * Zero-allocation cozy VFX system (threejs-aaa-vfx-builder principles):
 * - Multi-hue drifting cherry/rose blossom petals outside along the boulevard & balcony
 * - Soft radial-alpha rising steam wisps above Floor 1 espresso bar & Floor 2 lounge
 * - Sunlit diagonal window light shafts during morning & afternoon
 * - Dual-topology click/milestone burst: expanding golden shockwave ring + petal/sparkle shards
 */
export function CozyShopVfx() {
  const timeOfDay = useSceneStore((s) => s.timeOfDay);
  const weather = useSceneStore((s) => s.weather);
  const vfxEnabled = useGameConfigStore((s) => s.vfxEnabled);
  const qualityPreset = useGameConfigStore((s) => s.qualityPreset);
  const reducedMotion = useGameConfigStore((s) => s.reducedMotion);
  const activeLayout = useLayoutStore((s) => s.activeLayout);
  const lastBurst = useVfxStore((s) => s.lastBurst);

  const dims = useMemo(() => getEffectiveShopDimensions(activeLayout), [activeLayout]);
  const { width: W, length: L } = dims;
  const softPuffTex = useMemo(() => getSoftPuffTexture(), []);

  const petalCount =
    weather === 'petals' ? (qualityPreset === 'low' ? 0 : qualityPreset === 'mid' ? 24 : 52) : 0;
  const rainCount =
    weather === 'rain' ? (qualityPreset === 'low' ? 0 : qualityPreset === 'mid' ? 90 : 180) : 0;
  const steamCount = qualityPreset === 'low' ? 0 : 12;
  const burstCount = 24;

  const petalsRef = useRef<THREE.InstancedMesh>(null);
  const rainRef = useRef<THREE.InstancedMesh>(null);
  const steamRef = useRef<THREE.InstancedMesh>(null);
  const burstRef = useRef<THREE.InstancedMesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const ringMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const lastHandledBurstId = useRef(0);
  const ringLife = useRef(0);
  const ringActive = useRef(false);

  const petalSeeds = useMemo<PetalParticle[]>(() => {
    const arr: PetalParticle[] = [];
    const palette = ['#F4B8C4', '#FADCE2', '#FFF8F2', '#F7C9B6'];
    for (let i = 0; i < 52; i++) {
      const seed = (i * 1.6180339) % 1;
      arr.push({
        x: (seed - 0.5) * 22,
        y: 1.5 + ((i * 0.37) % 1) * 5.6,
        z: L / 2 + 0.8 + ((i * 0.71) % 1) * 12.5,
        speedY: 0.38 + ((i * 0.29) % 1) * 0.25,
        phase: i * 0.85,
        radius: 0.25 + ((i * 0.43) % 1) * 0.35,
        color: palette[i % palette.length],
      });
    }
    return arr;
  }, [L]);

  const rainSeeds = useMemo(() => {
    const drops: Array<{ x: number; y: number; z: number; speed: number }> = [];
    for (let i = 0; i < 180; i++) {
      let x = (((i * 0.6180339) % 1) - 0.5) * 34;
      let z = (((i * 0.381966) % 1) - 0.5) * 32 + 4;
      // Keep rain strictly outside the shop roof footprint
      if (Math.abs(x) < W / 2 + 0.45 && Math.abs(z) < L / 2 + 0.45) {
        z = L / 2 + 1.6 + ((i * 0.27) % 1) * 14;
      }
      drops.push({
        x,
        y: ((i * 0.47) % 1) * 12,
        z,
        speed: 13.5 + ((i * 0.19) % 1) * 4.5,
      });
    }
    return drops;
  }, [W, L]);

  const burstPool = useMemo<BurstParticle[]>(() => {
    return Array.from({ length: burstCount }, () => ({
      active: false,
      life: 0,
      maxLife: 0.9,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
    }));
  }, []);

  // Apply per-instance blossom colors cleanly once mounted or when count changes
  useEffect(() => {
    const mesh = petalsRef.current;
    if (!mesh || petalCount === 0) return;
    const c = new THREE.Color();
    for (let i = 0; i < petalCount; i++) {
      c.set(petalSeeds[i].color);
      mesh.setColorAt(i, c);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [petalCount, petalSeeds]);

  useFrame((state, rawDelta) => {
    if (!vfxEnabled) return;
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    // 1. Drifting outdoor & balcony petals
    if (petalsRef.current && petalCount > 0) {
      for (let i = 0; i < petalCount; i++) {
        const p = petalSeeds[i];
        if (!reducedMotion) {
          p.y -= p.speedY * dt;
          if (p.y < 0.08) {
            p.y = 6.4;
          }
        }
        const swayX = reducedMotion ? 0 : Math.sin(t * 1.1 + p.phase) * p.radius;
        const swayZ = reducedMotion ? 0 : Math.cos(t * 0.9 + p.phase) * p.radius * 0.7;
        dummy.position.set(p.x + swayX, p.y, p.z + swayZ);
        dummy.rotation.set(t * 0.9 + p.phase, t * 0.6 + p.phase, Math.sin(t + p.phase) * 0.8);
        dummy.scale.setScalar(1.15);
        dummy.updateMatrix();
        petalsRef.current.setMatrixAt(i, dummy.matrix);
      }
      petalsRef.current.instanceMatrix.needsUpdate = true;
    }

    // 1b. Outdoor rain streaks when weather === 'rain'
    if (rainRef.current && rainCount > 0) {
      for (let i = 0; i < rainCount; i++) {
        const d = rainSeeds[i];
        if (!reducedMotion) {
          d.y -= d.speed * dt;
          if (d.y < 0.1) d.y = 11.5;
        }
        dummy.position.set(d.x, d.y, d.z);
        dummy.rotation.set(0, 0, 0.08);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        rainRef.current.setMatrixAt(i, dummy.matrix);
      }
      rainRef.current.instanceMatrix.needsUpdate = true;
    }

    // 2. Soft billboard-style coffee steam puffs
    if (steamRef.current && steamCount > 0) {
      const barX = W / 2 - 0.85;
      const barZ = L * 0.22;
      for (let i = 0; i < steamCount; i++) {
        const cycle = reducedMotion ? i / steamCount : (t * 0.42 + i / steamCount) % 1;
        const onFloor2 = i >= steamCount / 2;
        const baseX = onFloor2 ? -W * 0.2 : barX;
        const baseY = onFloor2 ? FLOOR2_ELEVATION + 0.88 : 1.56;
        const baseZ = onFloor2 ? L * 0.18 : barZ;

        dummy.position.set(
          baseX + Math.sin(cycle * 6 + i) * 0.06,
          baseY + cycle * 0.58,
          baseZ + Math.cos(cycle * 5 + i) * 0.05,
        );
        dummy.quaternion.copy(state.camera.quaternion);
        const s = Math.sin(cycle * Math.PI) * 0.13;
        dummy.scale.setScalar(Math.max(0.001, s));
        dummy.updateMatrix();
        steamRef.current.setMatrixAt(i, dummy.matrix);
      }
      steamRef.current.instanceMatrix.needsUpdate = true;
    }

    // 3. Trigger dual-topology burst (expanding shockwave ring + petal/sparkle shards)
    if (lastBurst && lastBurst.id !== lastHandledBurstId.current) {
      lastHandledBurstId.current = lastBurst.id;
      if (!reducedMotion) {
        ringActive.current = true;
        ringLife.current = 0;
        if (ringRef.current) {
          ringRef.current.visible = true;
          ringRef.current.position.set(...lastBurst.position);
          ringRef.current.scale.setScalar(0.1);
        }
        if (ringMatRef.current) {
          ringMatRef.current.color.set(lastBurst.color);
          ringMatRef.current.opacity = 0.85;
        }
      }
      for (let i = 0; i < burstCount; i++) {
        const bp = burstPool[i];
        bp.active = true;
        bp.life = 0;
        bp.maxLife = 0.72 + (i % 4) * 0.12;
        bp.pos.set(...lastBurst.position);
        const angle = (i / burstCount) * Math.PI * 2;
        const speed = 0.9 + (i % 5) * 0.24;
        bp.vel.set(Math.cos(angle) * speed, 1.15 + (i % 3) * 0.42, Math.sin(angle) * speed);
      }
    }

    if (ringActive.current && ringRef.current && ringMatRef.current) {
      ringLife.current += dt;
      const p = Math.min(1, ringLife.current / 0.48);
      const easeOut = 1 - (1 - p) * (1 - p);
      ringRef.current.scale.setScalar(0.18 + easeOut * 1.35);
      ringMatRef.current.opacity = (1 - p) * 0.8;
      if (p >= 1) {
        ringActive.current = false;
        ringRef.current.visible = false;
      }
    }

    // 4. Advance burst shard particles
    if (burstRef.current) {
      for (let i = 0; i < burstCount; i++) {
        const bp = burstPool[i];
        if (!bp.active) {
          dummy.position.set(0, -20, 0);
          dummy.scale.setScalar(0.001);
          dummy.updateMatrix();
          burstRef.current.setMatrixAt(i, dummy.matrix);
          continue;
        }
        bp.life += dt;
        if (bp.life >= bp.maxLife) {
          bp.active = false;
        } else {
          bp.vel.y -= 2.6 * dt;
          bp.pos.addScaledVector(bp.vel, dt);
        }
        const progress = Math.min(1, bp.life / bp.maxLife);
        const s = Math.sin((1 - progress) * Math.PI * 0.5) * 0.036;
        dummy.position.copy(bp.pos);
        dummy.rotation.set(t * 3 + i, t * 2, 0);
        dummy.scale.setScalar(Math.max(0.001, s));
        dummy.updateMatrix();
        burstRef.current.setMatrixAt(i, dummy.matrix);
      }
      burstRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  if (!vfxEnabled) return null;

  const showSunbeams = timeOfDay !== 'evening' && weather !== 'rain' && qualityPreset !== 'low';

  return (
    <group name="CozyShopVfx">
      {petalCount > 0 && (
        <instancedMesh
          key={`petals-${petalCount}`}
          ref={petalsRef}
          args={[DRIFT_PETAL_GEOM, undefined, petalCount]}
          frustumCulled={false}
        >
          <meshStandardMaterial color="#FFFFFF" roughness={0.55} side={THREE.DoubleSide} />
        </instancedMesh>
      )}

      {rainCount > 0 && (
        <instancedMesh key={`rain-${rainCount}`} ref={rainRef} args={[undefined, undefined, rainCount]} frustumCulled={false}>
          <boxGeometry args={[0.014, 0.42, 0.014]} />
          <meshBasicMaterial color="#CFE3F5" transparent opacity={0.42} depthWrite={false} />
        </instancedMesh>
      )}

      {steamCount > 0 && (
        <instancedMesh ref={steamRef} args={[undefined, undefined, steamCount]} frustumCulled={false}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={softPuffTex}
            color="#FFF9F2"
            transparent
            opacity={0.34}
            depthWrite={false}
          />
        </instancedMesh>
      )}

      <instancedMesh ref={burstRef} args={[undefined, undefined, burstCount]} frustumCulled={false}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color="#FFE394"
          emissive="#FFB74D"
          emissiveIntensity={2.0}
          roughness={0.2}
        />
      </instancedMesh>

      {/* Expanding shockwave ring on hotspot / quest interactions */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.32, 0.44, 24]} />
        <meshBasicMaterial
          ref={ringMatRef}
          color="#FFE394"
          transparent
          opacity={0}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Soft sunlit diagonal window shafts during morning & afternoon */}
      {showSunbeams && (
        <group>
          <mesh position={[-W * 0.25, 1.5, L * 0.16]} rotation={[0.1, 0, -0.58]}>
            <cylinderGeometry args={[0.45, 0.95, 3.6, 12, 1, true]} />
            <meshBasicMaterial
              color={timeOfDay === 'afternoon' ? '#FFD59E' : '#FFF7E0'}
              transparent
              opacity={0.045}
              depthWrite={false}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
          <mesh position={[-W * 0.25, FLOOR2_ELEVATION + 1.5, L * 0.16]} rotation={[0.1, 0, -0.58]}>
            <cylinderGeometry args={[0.45, 0.95, 3.6, 12, 1, true]} />
            <meshBasicMaterial
              color={timeOfDay === 'afternoon' ? '#FFD59E' : '#FFF7E0'}
              transparent
              opacity={0.04}
              depthWrite={false}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}
