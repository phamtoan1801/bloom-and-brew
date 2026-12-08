import { Suspense, useEffect, useMemo, useRef } from 'react';
import { RoundedBox, Text, useTexture } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { LIGHTING_PRESETS } from '../../config/lightingPresets';
import { getEffectiveShopDimensions } from '../../config/shopDimensions';
import { THEME_PRESETS } from '../../config/themes';
import { createLatheVaseGeometry, createLeafGeometry } from '../../engine/proceduralGeometry';
import {
  getFabricTextureSet,
  getPetalMicroTexture,
  getPlasterRoughnessTexture,
  getWoodTextureSet,
} from '../../engine/proceduralTextures';
import { FLOOR2_ELEVATION, getStaircaseSpec } from '../../engine/spatialNavigation';
import { audioManager } from '../../services/audioManager';
import { useInteractionStore } from '../../stores/useInteractionStore';
import { useLayoutStore } from '../../stores/useLayoutStore';
import { useNavigationStore } from '../../stores/useNavigationStore';
import { useSceneStore } from '../../stores/useSceneStore';
import { useVfxStore } from '../../stores/useVfxStore';
import { FREE_GLB_MODELS, GlbFurnitureModel } from '../zones/GlbFurnitureModel';

const HANGING_POT_GEOM = createLatheVaseGeometry(0.115, 0.135, 0.17, 18);
const HANGING_LEAF_GEOM = createLeafGeometry(0.088, 0.046, 5, 7);

function createSeamlessArchGeometry(width: number, straightH: number, depth: number): THREE.ExtrudeGeometry {
  const hw = width / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, straightH);
  shape.absarc(0, straightH, hw, 0, Math.PI, false);
  shape.lineTo(-hw, 0);
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 36 });
}

function createArchBannerGeometry(width: number, straightH: number): THREE.ShapeGeometry {
  const hw = width / 2;
  const totalH = straightH + hw;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, straightH);
  shape.absarc(0, straightH, hw, 0, Math.PI, false);
  shape.lineTo(-hw, 0);
  const geom = new THREE.ShapeGeometry(shape, 40);
  const pos = geom.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uvs[i * 2] = (pos.getX(i) + hw) / width;
    uvs[i * 2 + 1] = pos.getY(i) / totalH;
  }
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geom;
}

const SEAMLESS_ARCH_GEOM = createSeamlessArchGeometry(2.44, 2.02, 0.032);
const SEAMLESS_ARCH_RIM_GEOM = createSeamlessArchGeometry(2.5, 2.02, 0.02);
const SEAMLESS_ARCH_BANNER_GEOM = createArchBannerGeometry(2.34, 2.02);

function HangingPlant({
  position,
  leafColor,
}: {
  position: [number, number, number];
  leafColor: string;
}) {
  const foliageRef = useRef<THREE.Group>(null);
  const leavesInstRef = useRef<THREE.InstancedMesh>(null);
  const petalMicro = useMemo(() => getPetalMicroTexture(), []);

  const cordSpecs = useMemo(() => {
    const up = new THREE.Vector3(0, 1, 0);
    const knot = new THREE.Vector3(0, 0.5, 0);
    return [0, 1, 2].map((i) => {
      const a = (i / 3) * Math.PI * 2;
      const rim = new THREE.Vector3(Math.sin(a) * 0.11, 0.145, Math.cos(a) * 0.11);
      const dir = new THREE.Vector3().subVectors(knot, rim);
      const len = dir.length();
      const mid = new THREE.Vector3().addVectors(rim, knot).multiplyScalar(0.5);
      const quat = new THREE.Quaternion().setFromUnitVectors(up, dir.normalize());
      return { pos: [mid.x, mid.y, mid.z] as [number, number, number], quat, len };
    });
  }, []);

  const leaves = useMemo(() => {
    const items: Array<{
      pos: [number, number, number];
      rot: [number, number, number];
      scale: number;
      color: string;
    }> = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      items.push({
        pos: [Math.sin(a) * 0.055, 0.165, Math.cos(a) * 0.055],
        rot: [0.85 + (i % 2) * 0.25, a, 0],
        scale: 0.95 + (i % 3) * 0.1,
        color: i % 2 === 0 ? leafColor : '#669463',
      });
    }
    for (let v = 0; v < 3; v++) {
      const baseAngle = (v / 3) * Math.PI * 2 + 0.4;
      for (let step = 0; step < 3; step++) {
        const a = baseAngle + step * 0.18;
        const r = 0.125 + step * 0.012;
        const y = 0.13 - step * 0.085;
        items.push({
          pos: [Math.sin(a) * r, y, Math.cos(a) * r],
          rot: [1.55 + step * 0.12, a + (step % 2 === 0 ? 0.35 : -0.35), 0],
          scale: 0.92 - step * 0.08,
          color: step % 2 === 0 ? leafColor : '#83AE7B',
        });
      }
    }
    return items;
  }, [leafColor]);

  useEffect(() => {
    const inst = leavesInstRef.current;
    if (!inst) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    leaves.forEach((lf, idx) => {
      dummy.position.set(lf.pos[0], lf.pos[1], lf.pos[2]);
      dummy.rotation.set(lf.rot[0], lf.rot[1], lf.rot[2]);
      dummy.scale.setScalar(lf.scale);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
      color.set(lf.color);
      inst.setColorAt(idx, color);
    });
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
  }, [leaves]);

  useFrame((state) => {
    if (!foliageRef.current) return;
    const t = state.clock.elapsedTime;
    foliageRef.current.rotation.z = Math.sin(t * 1.1 + position[2]) * 0.025;
    foliageRef.current.rotation.x = Math.cos(t * 0.9 + position[0]) * 0.018;
  });

  return (
    <group position={position}>
      {/* Ceiling mount rosette & top suspension cord */}
      <mesh position={[0, 0.67, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.032, 10]} />
        <meshStandardMaterial color="#5C4030" metalness={0.4} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.585, 0]}>
        <cylinderGeometry args={[0.0085, 0.0085, 0.17, 6]} />
        <meshStandardMaterial color="#6F523B" roughness={0.88} />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <sphereGeometry args={[0.015, 8, 8]} />
        <meshStandardMaterial color="#5C4030" metalness={0.35} roughness={0.5} />
      </mesh>
      {cordSpecs.map((c, i) => (
        <mesh key={i} position={c.pos} quaternion={c.quat}>
          <cylinderGeometry args={[0.007, 0.007, c.len, 6]} />
          <meshStandardMaterial color="#6F523B" roughness={0.88} />
        </mesh>
      ))}

      <group ref={foliageRef}>
        <mesh geometry={HANGING_POT_GEOM} position={[0, 0, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial color="#D4876A" roughness={0.58} clearcoat={0.18} />
        </mesh>
        <mesh position={[0, 0.155, 0]}>
          <cylinderGeometry args={[0.106, 0.106, 0.018, 12]} />
          <meshStandardMaterial color="#433026" roughness={0.95} />
        </mesh>
        <instancedMesh
          ref={leavesInstRef}
          args={[HANGING_LEAF_GEOM, undefined, leaves.length]}
          frustumCulled={false}
        >
          <meshPhysicalMaterial
            bumpMap={petalMicro}
            bumpScale={0.002}
            roughness={0.52}
            sheen={0.38}
            sheenColor="#BBE0B3"
            side={THREE.DoubleSide}
          />
        </instancedMesh>
      </group>
    </group>
  );
}

function StringLights({
  active,
  width,
  length,
  ceilingY,
}: {
  active: boolean;
  width: number;
  length: number;
  ceilingY: number;
}) {
  const bulbsRef = useRef<THREE.InstancedMesh>(null);
  const socketsRef = useRef<THREE.InstancedMesh>(null);

  const { bulbPositions, cableGeometries } = useMemo(() => {
    const pts: Array<[number, number, number]> = [];
    const cables: THREE.BufferGeometry[] = [];
    const spanCount = length >= 13 ? 4 : 3;
    const spans = Array.from({ length: spanCount }, (_, idx) =>
      THREE.MathUtils.lerp(-length * 0.36, length * 0.28, idx / (spanCount - 1)),
    );

    const bulbsPerSpan = Math.max(8, Math.round(width * 1.15));

    for (const zBase of spans) {
      const curvePts: THREE.Vector3[] = [];
      const steps = 16;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const x = THREE.MathUtils.lerp(-width / 2 + 0.14, width / 2 - 0.14, t);
        const sag = Math.sin(t * Math.PI) * 0.28;
        const z = zBase + Math.sin(t * Math.PI) * 0.24;
        curvePts.push(new THREE.Vector3(x, ceilingY - 0.3 - sag, z));
      }
      const curve = new THREE.CatmullRomCurve3(curvePts);
      cables.push(new THREE.TubeGeometry(curve, 22, 0.0045, 5, false));

      for (let i = 0; i < bulbsPerSpan; i++) {
        const t = (i + 0.5) / bulbsPerSpan;
        const pt = curve.getPoint(t);
        pts.push([pt.x, pt.y - 0.032, pt.z]);
      }
    }

    return { bulbPositions: pts, cableGeometries: cables };
  }, [width, length, ceilingY]);

  useEffect(() => {
    return () => {
      cableGeometries.forEach((g) => g.dispose());
    };
  }, [cableGeometries]);

  useEffect(() => {
    const bulbs = bulbsRef.current;
    const sockets = socketsRef.current;
    if (!bulbs || !sockets) return;
    const dummy = new THREE.Object3D();

    bulbPositions.forEach((pos, idx) => {
      dummy.position.set(pos[0], pos[1], pos[2]);
      dummy.scale.set(0.85, 1.15, 0.85);
      dummy.updateMatrix();
      bulbs.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(pos[0], pos[1] + 0.032, pos[2]);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      sockets.setMatrixAt(idx, dummy.matrix);
    });

    bulbs.instanceMatrix.needsUpdate = true;
    sockets.instanceMatrix.needsUpdate = true;
    bulbs.computeBoundingSphere();
    sockets.computeBoundingSphere();
  }, [bulbPositions]);

  return (
    <group key={`${width}-${length}-${ceilingY}`}>
      {cableGeometries.map((geom, i) => (
        <mesh key={i} geometry={geom}>
          <meshStandardMaterial color="#3A2E28" roughness={0.65} metalness={0.2} />
        </mesh>
      ))}
      <instancedMesh ref={socketsRef} args={[undefined, undefined, bulbPositions.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.011, 0.013, 0.026, 7]} />
        <meshStandardMaterial color="#B58E58" metalness={0.65} roughness={0.35} />
      </instancedMesh>
      <instancedMesh ref={bulbsRef} args={[undefined, undefined, bulbPositions.length]} frustumCulled={false}>
        <sphereGeometry args={[0.032, 10, 10]} />
        <meshPhysicalMaterial
          color={active ? '#FFF4CE' : '#F4EEE6'}
          emissive={active ? '#FFB547' : '#3A2C1E'}
          emissiveIntensity={active ? 2.5 : 0.08}
          roughness={0.14}
        />
      </instancedMesh>
    </group>
  );
}

/**
 * Instanced timber floorboards (2 draw calls total per floor instead of 30+ individual boxes).
 */
function InstancedFloorPlanks({
  width,
  length,
  y,
  woodA,
  woodB,
}: {
  width: number;
  length: number;
  y: number;
  woodA: ReturnType<typeof getWoodTextureSet>;
  woodB: ReturnType<typeof getWoodTextureSet>;
}) {
  const refA = useRef<THREE.InstancedMesh>(null);
  const refB = useRef<THREE.InstancedMesh>(null);

  const plankCount = Math.max(18, Math.round(width * 2.8));
  const plankW = width / plankCount;
  const countA = Math.ceil(plankCount / 2);
  const countB = Math.floor(plankCount / 2);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    let idxA = 0;
    let idxB = 0;
    for (let i = 0; i < plankCount; i++) {
      const x = -width / 2 + plankW / 2 + i * plankW;
      dummy.position.set(x, y, 0);
      dummy.scale.set(plankW - 0.008, 0.03, length);
      dummy.updateMatrix();
      if (i % 2 === 0 && refA.current) {
        refA.current.setMatrixAt(idxA++, dummy.matrix);
      } else if (refB.current) {
        refB.current.setMatrixAt(idxB++, dummy.matrix);
      }
    }
    if (refA.current) {
      refA.current.instanceMatrix.needsUpdate = true;
      refA.current.computeBoundingSphere();
    }
    if (refB.current) {
      refB.current.instanceMatrix.needsUpdate = true;
      refB.current.computeBoundingSphere();
    }
  }, [width, length, y, plankCount, plankW]);

  return (
    <group>
      <instancedMesh ref={refA} args={[undefined, undefined, countA]} receiveShadow frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshPhysicalMaterial
          map={woodA.map}
          roughnessMap={woodA.roughnessMap}
          bumpMap={woodA.bumpMap}
          bumpScale={0.003}
          roughness={0.58}
          clearcoat={0.14}
        />
      </instancedMesh>
      <instancedMesh ref={refB} args={[undefined, undefined, countB]} receiveShadow frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshPhysicalMaterial
          map={woodB.map}
          roughnessMap={woodB.roughnessMap}
          bumpMap={woodB.bumpMap}
          bumpScale={0.003}
          roughness={0.6}
          clearcoat={0.12}
        />
      </instancedMesh>
    </group>
  );
}

/**
 * Interior Oak & Tempered Glass Staircase climbing from Floor 1 (z = -0.5, y = 0)
 * up to Floor 2 (z = -4.1, y = 3.6) along the right-rear corridor.
 */
function StaircaseAssembly({
  width,
  woodPrimary,
  woodSecondary,
  metalAccent,
}: {
  width: number;
  woodPrimary: ReturnType<typeof getWoodTextureSet>;
  woodSecondary: ReturnType<typeof getWoodTextureSet>;
  metalAccent: string;
}) {
  const stepsRef = useRef<THREE.InstancedMesh>(null);
  const stairs = useMemo(
    () =>
      getStaircaseSpec({
        width,
        length: 11,
        height: 3.6,
        wallThickness: 0.16,
        entranceZ: 5.5,
        walkableMargin: 0.35,
        zones: {
          flower: { label: '', minX: -3, maxX: 0, minZ: -5, maxZ: 5 },
          cafe: { label: '', minX: 0, maxX: 3, minZ: -5, maxZ: 5 },
        },
      }),
    [width],
  );

  const stepCount = 16;
  const centerX = (stairs.minX + stairs.maxX) / 2;
  const stairW = stairs.maxX - stairs.minX;
  const runLength = Math.abs(stairs.startZ - stairs.endZ);
  const stepDepth = runLength / stepCount;
  const stepRise = FLOOR2_ELEVATION / stepCount;
  const slopeAngle = Math.atan2(FLOOR2_ELEVATION, runLength);
  const slopeLen = Math.hypot(FLOOR2_ELEVATION, runLength);

  useEffect(() => {
    if (!stepsRef.current) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < stepCount; i++) {
      const t = (i + 0.5) / stepCount;
      const z = THREE.MathUtils.lerp(stairs.startZ, stairs.endZ, t);
      const y = t * FLOOR2_ELEVATION;
      dummy.position.set(centerX, y - stepRise * 0.25, z);
      dummy.scale.set(stairW - 0.06, 0.06, stepDepth + 0.03);
      dummy.updateMatrix();
      stepsRef.current.setMatrixAt(i, dummy.matrix);
    }
    stepsRef.current.instanceMatrix.needsUpdate = true;
    stepsRef.current.computeBoundingSphere();
  }, [centerX, stairW, stepDepth, stepRise, stairs.startZ, stairs.endZ]);

  const midZ = (stairs.startZ + stairs.endZ) / 2;
  const midY = FLOOR2_ELEVATION / 2;

  return (
    <group name="InteriorStaircase">
      {/* 16 Solid oak treads (1 draw call) */}
      <instancedMesh ref={stepsRef} args={[undefined, undefined, stepCount]} castShadow receiveShadow frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshPhysicalMaterial map={woodPrimary.map} roughness={0.56} clearcoat={0.18} />
      </instancedMesh>

      {/* Left & Right inclined timber stringer beams */}
      {[-stairW / 2 + 0.02, stairW / 2 - 0.02].map((dx, i) => (
        <mesh
          key={i}
          position={[centerX + dx, midY - 0.08, midZ]}
          rotation={[slopeAngle, 0, 0]}
          castShadow
        >
          <boxGeometry args={[0.06, 0.18, slopeLen + 0.15]} />
          <meshStandardMaterial map={woodSecondary.map} roughness={0.65} />
        </mesh>
      ))}

      {/* Tempered glass balustrade on the inner side of stairs */}
      <mesh position={[stairs.minX + 0.02, midY + 0.42, midZ]} rotation={[slopeAngle, 0, 0]}>
        <boxGeometry args={[0.02, 0.85, slopeLen - 0.1]} />
        <meshPhysicalMaterial
          color="#E5F4FA"
          roughness={0.07}
          metalness={0.08}
          clearcoat={1}
          clearcoatRoughness={0.05}
          transparent
          opacity={0.32}
          depthWrite={false}
        />
      </mesh>

      {/* Oak handrail */}
      <mesh position={[stairs.minX + 0.02, midY + 0.86, midZ]} rotation={[slopeAngle, 0, 0]}>
        <boxGeometry args={[0.055, 0.05, slopeLen - 0.06]} />
        <meshStandardMaterial map={woodSecondary.map} roughness={0.52} />
      </mesh>

      {/* Brass floor post & Directional sign to Floor 2 Cafe */}
      <mesh position={[stairs.minX + 0.02, 0.48, stairs.startZ + 0.04]} castShadow>
        <cylinderGeometry args={[0.024, 0.028, 0.96, 10]} />
        <meshStandardMaterial color={metalAccent} metalness={0.65} roughness={0.32} />
      </mesh>

      {/* Directional sign mounted flush against right wall beside staircase entry */}
      <group position={[width / 2 - 0.2, 2.02, stairs.startZ + 0.25]} rotation={[0, -Math.PI / 2, 0]}>
        <RoundedBox args={[0.88, 0.24, 0.035]} radius={0.015} castShadow>
          <meshStandardMaterial map={woodSecondary.map} roughness={0.6} />
        </RoundedBox>
        <Text
          position={[0, 0.03, 0.022]}
          fontSize={0.06}
          color="#FFF7E6"
          anchorX="center"
          anchorY="middle"
        >
          LẦU 2 · KHÔNG GIAN CAFE
        </Text>
        <Text
          position={[0, -0.045, 0.022]}
          fontSize={0.044}
          color="#F4D4D4"
          anchorX="center"
          anchorY="middle"
        >
          Sofa Đọc Sách &amp; Ban Công Ngắm Phố
        </Text>
      </group>
    </group>
  );
}

/**
 * Interior framed real photographs & Floor 1 / Floor 2 brand logo emblems.
 */
function RealPhotoDecorLayer({
  width: W,
  length: L,
  wallThickness: T,
  frameColor,
  showFloor2,
  lampsOn,
  woodMap,
}: {
  width: number;
  length: number;
  wallThickness: number;
  frameColor: string;
  showFloor2: boolean;
  lampsOn: boolean;
  woodMap: THREE.Texture;
}) {
  const textures = useTexture([
    '/images/brand/logo-main.jpg',
    '/images/flowers/rose-pastel.jpg',
    '/images/flowers/tulip-peach.jpg',
    '/images/menu/rose-latte.jpg',
    '/images/brand/cip-cup-sleeve.jpg',
    '/images/brand/cip-cards-apron.jpg',
    '/images/brand/checkin-banner.jpg',
  ]);

  useMemo(() => {
    textures.forEach((tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
    });
  }, [textures]);

  const [logoTex, roseTex, tulipTex, latteTex, cipCupTex, cipCardsTex, checkinBannerTex] = textures;
  const frameXOffset = Math.min(W * 0.3, W / 2 - 0.85);

  const floor1Frames = [
    { pos: [-frameXOffset - 0.25, 2.0, -L / 2 + T / 2 + 0.02] as [number, number, number], rotY: 0, tex: roseTex },
    { pos: [frameXOffset, 2.0, -L / 2 + T / 2 + 0.02] as [number, number, number], rotY: 0, tex: cipCupTex },
    { pos: [-W / 2 + T / 2 + 0.02, 1.98, -0.95] as [number, number, number], rotY: Math.PI / 2, tex: tulipTex },
  ];

  const floor2Frames = [
    { pos: [-W * 0.22, FLOOR2_ELEVATION + 1.85, -L / 2 + T / 2 + 0.02] as [number, number, number], rotY: 0, tex: latteTex },
    { pos: [W * 0.06, FLOOR2_ELEVATION + 1.85, -L / 2 + T / 2 + 0.02] as [number, number, number], rotY: 0, tex: cipCardsTex },
    { pos: [-W / 2 + T / 2 + 0.02, FLOOR2_ELEVATION + 2.15, -L * 0.18] as [number, number, number], rotY: Math.PI / 2, tex: roseTex },
  ];

  const allFrames = showFloor2 ? [...floor1Frames, ...floor2Frames] : floor1Frames;

  return (
    <group name="RealPhotoDecorLayer">
      {/* Seamless Arch-Shaped Botanical Banner Mounted In Front of Arch Wall + Gallery Spotlight */}
      <group position={[0, 0, -L / 2 + T / 2 + 0.052]}>
        <mesh geometry={SEAMLESS_ARCH_BANNER_GEOM}>
          <meshStandardMaterial map={checkinBannerTex} roughness={0.86} />
        </mesh>

        {/* Miniature Brass Gallery Picture Light + Warm Wash */}
        <group position={[0, 3.24, 0.1]}>
          <mesh position={[0, 0, -0.06]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.01, 0.01, 0.14, 8]} />
            <meshStandardMaterial color="#C89F68" metalness={0.75} roughness={0.28} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.022, 0.022, 0.34, 12]} />
            <meshStandardMaterial color="#C89F68" metalness={0.75} roughness={0.28} />
          </mesh>
          <mesh position={[0, -0.018, 0]}>
            <boxGeometry args={[0.3, 0.01, 0.018]} />
            <meshStandardMaterial color="#FFF3D6" emissive="#FFC978" emissiveIntensity={lampsOn ? 1.8 : 0.85} />
          </mesh>
          <pointLight
            position={[0, -0.1, 0.24]}
            color="#FFE1B0"
            intensity={lampsOn ? 1.15 : 0.45}
            distance={3.8}
            decay={2}
          />
        </group>
      </group>

      {/* Twin Symmetrical Brushed-Brass & Opal Glass Wall Sconces Bridging Arch & Frames */}
      {[-1.62, 1.62].map((sx, sIdx) => (
        <group key={`sconce-${sIdx}`} position={[sx, 2.08, -L / 2 + T / 2 + 0.06]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.022, 16]} />
            <meshStandardMaterial color="#C89F68" metalness={0.78} roughness={0.26} />
          </mesh>
          <mesh position={[0, 0, 0.055]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.09, 8]} />
            <meshStandardMaterial color="#C89F68" metalness={0.78} roughness={0.26} />
          </mesh>
          <mesh position={[0, 0.08, 0.095]}>
            <cylinderGeometry args={[0.052, 0.038, 0.14, 14]} />
            <meshStandardMaterial
              color="#FFF6E2"
              emissive="#FFC470"
              emissiveIntensity={lampsOn ? 1.85 : 0.38}
              roughness={0.25}
            />
          </mesh>
        </group>
      ))}

      {/* Floor 1 Round Brand Logo Medallion Centered in Upper Arch Apex */}
      <group position={[0, 2.86, -L / 2 + T / 2 + 0.068]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.25, 0.25, 0.028, 28]} />
          <meshStandardMaterial color="#C89F68" metalness={0.72} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0, 0.016]}>
          <circleGeometry args={[0.228, 28]} />
          <meshPhysicalMaterial map={logoTex} roughness={0.32} clearcoat={0.35} />
        </mesh>
      </group>

      {/* Fluted Walnut & Cream-Terrazzo Check-in Credenza + High-Contrast Founder Plaque */}
      <group position={[0, 0, -L / 2 + T / 2 + 0.26]}>
        {/* Tapered Brass Legs (0.22m tall so warm oak floor reads cleanly beneath) */}
        {[
          [-0.68, -0.14],
          [0.68, -0.14],
          [-0.68, 0.14],
          [0.68, 0.14],
        ].map(([lx, lz], i) => (
          <mesh key={`cleg-${i}`} position={[lx, 0.11, lz]} castShadow>
            <cylinderGeometry args={[0.02, 0.013, 0.22, 10]} />
            <meshStandardMaterial color="#C89F68" metalness={0.78} roughness={0.26} />
          </mesh>
        ))}
        {/* Walnut-Grain Cabinet Body */}
        <RoundedBox args={[1.52, 0.5, 0.36]} radius={0.02} position={[0, 0.47, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial map={woodMap} color="#7A523B" roughness={0.52} clearcoat={0.18} />
        </RoundedBox>
        {/* Twin Recessed Front Door Panels & 10 Vertical Fluted Oak Slats */}
        {[-0.36, 0.36].map((dx, dIdx) => (
          <RoundedBox key={`door-${dIdx}`} args={[0.66, 0.42, 0.018]} radius={0.008} position={[dx, 0.47, 0.178]}>
            <meshStandardMaterial map={woodMap} color="#6E4732" roughness={0.56} />
          </RoundedBox>
        ))}
        {Array.from({ length: 10 }).map((_, sIdx) => (
          <mesh key={`cslat-${sIdx}`} position={[-0.63 + sIdx * 0.14, 0.47, 0.188]} castShadow>
            <boxGeometry args={[0.022, 0.38, 0.012]} />
            <meshStandardMaterial map={woodMap} color="#8D6147" roughness={0.54} />
          </mesh>
        ))}
        {/* Twin Brushed-Brass Half-Moon Center Handles */}
        {[-0.055, 0.055].map((hx, hIdx) => (
          <mesh key={`chandle-${hIdx}`} position={[hx, 0.52, 0.194]}>
            <cylinderGeometry args={[0.022, 0.022, 0.012, 12]} />
            <meshStandardMaterial color="#D4AF6A" metalness={0.82} roughness={0.24} />
          </mesh>
        ))}
        {/* Brass Bottom Trim */}
        <mesh position={[0, 0.23, 0.184]}>
          <boxGeometry args={[1.48, 0.018, 0.01]} />
          <meshStandardMaterial color="#C89F68" metalness={0.78} roughness={0.26} />
        </mesh>
        {/* Cream Terrazzo Top */}
        <RoundedBox args={[1.58, 0.045, 0.4]} radius={0.012} position={[0, 0.742, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial color="#F7EFE4" roughness={0.28} clearcoat={0.42} />
        </RoundedBox>

        {/* Left: Real CC0 Glass Vase Flowers */}
        <GlbFurnitureModel
          url={FREE_GLB_MODELS.glassVaseFlowers}
          position={[-0.5, 0.764, 0]}
          targetHeight={0.42}
          castShadow={false}
        />

        {/* Right: Satin Ribbon Gift Box + CC0 Hurricane Candle with Warm Flame */}
        <group position={[0.42, 0.825, -0.02]}>
          <RoundedBox args={[0.2, 0.12, 0.18]} radius={0.012}>
            <meshStandardMaterial color="#F1C3CC" roughness={0.68} />
          </RoundedBox>
          <mesh position={[0, 0.002, 0]}>
            <boxGeometry args={[0.205, 0.124, 0.026]} />
            <meshStandardMaterial color="#FFF4E6" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.002, 0]}>
            <boxGeometry args={[0.026, 0.124, 0.185]} />
            <meshStandardMaterial color="#FFF4E6" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.072, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.024, 0.008, 6, 12]} />
            <meshStandardMaterial color="#D4AF6A" metalness={0.4} roughness={0.35} />
          </mesh>
        </group>
        <group position={[0.62, 0.764, 0.05]}>
          <GlbFurnitureModel
            url={FREE_GLB_MODELS.hurricaneCandle}
            position={[0, 0, 0]}
            targetHeight={0.2}
            emissiveTint="#FFBD63"
            emissiveIntensity={1.2}
            castShadow={false}
          />
          <mesh position={[0, 0.11, 0]}>
            <sphereGeometry args={[0.015, 8, 8]} />
            <meshStandardMaterial color="#FFF3C4" emissive="#FFA73B" emissiveIntensity={3.2} />
          </mesh>
        </group>

        {/* Double-Framed Brushed-Brass & Cream-Cotton Founder Plaque (High Contrast) */}
        <group position={[0, 1.4, -0.185]}>
          <RoundedBox args={[0.94, 0.28, 0.018]} radius={0.012} castShadow>
            <meshStandardMaterial color="#C89F68" metalness={0.78} roughness={0.26} />
          </RoundedBox>
          <RoundedBox args={[0.88, 0.22, 0.022]} radius={0.008} position={[0, 0, 0.004]}>
            <meshStandardMaterial color="#FDF8F3" roughness={0.82} />
          </RoundedBox>
          {[
            [-0.41, 0.09],
            [0.41, 0.09],
            [-0.41, -0.09],
            [0.41, -0.09],
          ].map(([bx, by], i) => (
            <mesh key={`stud-${i}`} position={[bx, by, 0.016]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.008, 0.008, 0.006, 8]} />
              <meshStandardMaterial color="#C89F68" metalness={0.8} roughness={0.25} />
            </mesh>
          ))}
          <Text position={[0, 0.036, 0.018]} fontSize={0.056} color="#2B1B14" anchorX="center" anchorY="middle">
            Founder: Đặng Việt Nhơn
          </Text>
          <Text position={[0, -0.036, 0.018]} fontSize={0.038} color="#8E3A4D" anchorX="center" anchorY="middle">
            Món quà từ Lưu Phạm Toàn
          </Text>
        </group>

        {/* Upright Brass Easel Secret Wax-Sealed Love Letter Envelope */}
        <group
          name="secret-love-letter"
          position={[0, 0.764, 0.04]}
          onClick={(e) => {
            e.stopPropagation();
            audioManager.playCelebrationChime();
            useVfxStore.getState().triggerBurst([0, 1.0, -L / 2 + 0.4], '#F29DAA');
            useInteractionStore.getState().openPanel('love-letter');
          }}
        >
          {/* Brass Easel Base & Rear Prop */}
          <RoundedBox args={[0.16, 0.014, 0.1]} radius={0.004} position={[0, 0.007, 0]}>
            <meshStandardMaterial color="#C89F68" metalness={0.78} roughness={0.26} />
          </RoundedBox>
          <mesh position={[0, 0.06, -0.04]} rotation={[0.42, 0, 0]}>
            <boxGeometry args={[0.02, 0.13, 0.012]} />
            <meshStandardMaterial color="#C89F68" metalness={0.78} roughness={0.26} />
          </mesh>
          {/* Blush-Pink Cotton Envelope Tilted Toward Viewer */}
          <group position={[0, 0.095, 0.01]} rotation={[-0.58, 0, 0]}>
            <RoundedBox args={[0.26, 0.18, 0.018]} radius={0.006} castShadow>
              <meshStandardMaterial color="#F6D5DD" roughness={0.62} />
            </RoundedBox>
            <mesh position={[0, -0.01, 0.012]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.028, 0.028, 0.012, 16]} />
              <meshStandardMaterial
                color="#B84E64"
                emissive="#E86A84"
                emissiveIntensity={1.1}
                roughness={0.28}
              />
            </mesh>
          </group>
          <Text position={[0, 0.018, 0.095]} rotation={[-Math.PI / 2.6, 0, 0]} fontSize={0.026} color="#8E3A4D" anchorX="center">
            Chạm mở thiệp
          </Text>
        </group>
      </group>

      {allFrames.map((art, idx) => (
        <group key={idx} position={art.pos} rotation={[0, art.rotY, 0]}>
          <RoundedBox args={[0.62, 0.78, 0.03]} radius={0.01} smoothness={2} castShadow>
            <meshStandardMaterial color={frameColor} roughness={0.58} />
          </RoundedBox>
          <mesh position={[0, 0, 0.016]}>
            <planeGeometry args={[0.53, 0.69]} />
            <meshStandardMaterial color="#FFFDF9" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.01, 0.018]}>
            <planeGeometry args={[0.43, 0.56]} />
            <meshPhysicalMaterial map={art.tex} roughness={0.25} clearcoat={0.42} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function ShopShell() {
  const themeId = useSceneStore((s) => s.themeId);
  const wallColorOverride = useSceneStore((s) => s.wallColorOverride);
  const timeOfDay = useSceneStore((s) => s.timeOfDay);
  const viewFloor = useSceneStore((s) => s.viewFloor);
  const navMode = useNavigationStore((s) => s.mode);
  const activeLayout = useLayoutStore((s) => s.activeLayout);

  const theme = THEME_PRESETS[themeId];
  const lighting = LIGHTING_PRESETS[timeOfDay];
  const wallColor = wallColorOverride ?? theme.wallColor;
  const isCutaway = navMode === 'overview';
  const showFloor2 = !(isCutaway && viewFloor === 'floor1');
  const showRoof = !isCutaway || viewFloor === 'all';

  const dims = useMemo(() => getEffectiveShopDimensions(activeLayout), [activeLayout]);
  const { width: W, length: L, wallThickness: T } = dims;
  const H1 = FLOOR2_ELEVATION;
  const H2 = 3.4;
  const ROOF_Y = H1 + H2; // 7.0m

  const stairs = useMemo(() => getStaircaseSpec(dims), [dims]);

  const woodFloorA = useMemo(() => getWoodTextureSet(theme.floorColor), [theme.floorColor]);
  const woodFloorB = useMemo(() => getWoodTextureSet(theme.floorPlankAlt), [theme.floorPlankAlt]);
  const woodPrimaryTex = useMemo(() => getWoodTextureSet(theme.woodPrimary), [theme.woodPrimary]);
  const woodSecondaryTex = useMemo(
    () => getWoodTextureSet(theme.woodSecondary),
    [theme.woodSecondary],
  );
  const plasterRough = useMemo(() => getPlasterRoughnessTexture(), []);
  const rugFabric = useMemo(() => getFabricTextureSet(theme.trimColor), [theme.trimColor]);
  const matFabric = useMemo(() => getFabricTextureSet('#B98A63'), []);

  const rugLength = Math.max(6.2, L - 3.6);
  const windowLen = L * 0.52;
  const solidBackLen = L - windowLen;
  const windowCenterZ = L / 2 - windowLen / 2;
  const solidBackCenterZ = -L / 2 + solidBackLen / 2;
  const rafterCount = Math.max(5, Math.round(L / 2.2));

  // Floor 2 Slab segments leaving exact open stairwell cutout [stairs.minX - 0.04, W/2] x [stairs.endZ, stairs.startZ]
  const stairHoleMinX = stairs.minX - 0.04;
  const mainSlabW = stairHoleMinX - -W / 2;
  const mainSlabCenterX = -W / 2 + mainSlabW / 2;
  const rightStripW = W / 2 - stairHoleMinX;
  const rightStripCenterX = stairHoleMinX + rightStripW / 2;
  const frontSlabLen = L / 2 - stairs.startZ;
  const frontSlabCenterZ = stairs.startZ + frontSlabLen / 2;
  const rearLandingLen = Math.max(0.5, stairs.endZ - -L / 2);
  const rearLandingCenterZ = -L / 2 + rearLandingLen / 2;

  return (
    <group name="ArchitectureShell">
      {/* ==================== FLOOR 1 (Flower Boutique & Coffee Order Bar) ==================== */}
      <InstancedFloorPlanks width={W} length={L} y={-0.015} woodA={woodFloorA} woodB={woodFloorB} />
      <mesh position={[0, -0.045, 0]}>
        <boxGeometry args={[W + T * 2, 0.02, L + T * 2]} />
        <meshStandardMaterial color={theme.woodSecondary} roughness={0.9} />
      </mesh>

      {/* Floor 1 Vintage cream-rose central aisle runner rug (matches 2D aisle-stairs view) */}
      <group position={[0, 0.016, 0.75]}>
        <RoundedBox args={[Math.min(1.42, W * 0.175), 0.008, rugLength + 0.14]} radius={0.004} position={[0, -0.002, 0]} receiveShadow>
          <meshStandardMaterial color="#C98A92" roughness={0.94} />
        </RoundedBox>
        <RoundedBox args={[Math.min(1.26, W * 0.155), 0.012, rugLength]} radius={0.005} position={[0, 0.002, 0]} receiveShadow>
          <meshStandardMaterial
            map={rugFabric.map}
            bumpMap={rugFabric.bumpMap}
            bumpScale={0.004}
            color="#F5EAE0"
            roughness={0.92}
          />
        </RoundedBox>
      </group>

      {/* Floor 1 Back Wall */}
      <mesh position={[0, H1 / 2, -L / 2]} receiveShadow castShadow>
        <boxGeometry args={[W + T * 2, H1, T]} />
        <meshStandardMaterial
          color={wallColor}
          roughnessMap={plasterRough}
          bumpMap={plasterRough}
          bumpScale={0.002}
          roughness={0.86}
        />
      </mesh>

      {/* Seamless Extruded Check-in Arch Niche & Architectural Boutique Lettering */}
      <group position={[0, 0, -L / 2 + T / 2 + 0.01]}>
        <mesh geometry={SEAMLESS_ARCH_RIM_GEOM} position={[0, 0, 0]}>
          <meshStandardMaterial color="#C89F68" metalness={0.72} roughness={0.28} />
        </mesh>
        <mesh geometry={SEAMLESS_ARCH_GEOM} position={[0, 0, 0.006]} receiveShadow>
          <meshStandardMaterial color={theme.accentWallColor} roughnessMap={plasterRough} roughness={0.82} />
        </mesh>
        {/* Hairline Brushed-Brass Architectural Rules */}
        <mesh position={[0, 2.48, 0.048]}>
          <boxGeometry args={[1.56, 0.012, 0.01]} />
          <meshStandardMaterial color="#C89F68" metalness={0.78} roughness={0.26} />
        </mesh>
        <mesh position={[0, 2.18, 0.048]}>
          <boxGeometry args={[1.56, 0.012, 0.01]} />
          <meshStandardMaterial color="#C89F68" metalness={0.78} roughness={0.26} />
        </mesh>
        {/* Sculpted Architectural Boutique Lettering */}
        <Text position={[0.005, 2.336, 0.05]} fontSize={0.195} color="#C89F68" anchorX="center" anchorY="middle" letterSpacing={0.11}>
          BLOOM &amp; BREW
        </Text>
        <Text position={[0, 2.34, 0.054]} fontSize={0.195} color="#3A2318" anchorX="center" anchorY="middle" letterSpacing={0.11}>
          BLOOM &amp; BREW
        </Text>
        <Text position={[0, 2.08, 0.052]} fontSize={0.072} color="#5C4033" anchorX="center" anchorY="middle">
          Hoa Tươi Đà Lạt · Cà Phê Thủ Công
        </Text>
      </group>

      {/* Floor 1 Left & Right Walls with Large Windows looking onto the Street */}
      {[-1, 1].map((side) => {
        const wallX = side * (W / 2);
        const sillOffset = side * -0.05;
        return (
          <group key={`f1-wall-${side}`}>
            <mesh position={[wallX, H1 / 2, solidBackCenterZ]} receiveShadow castShadow>
              <boxGeometry args={[T, H1, solidBackLen]} />
              <meshStandardMaterial color={wallColor} roughnessMap={plasterRough} roughness={0.86} />
            </mesh>
            <mesh position={[wallX, 0.56, windowCenterZ]} receiveShadow castShadow>
              <boxGeometry args={[T, 1.12, windowLen]} />
              <meshStandardMaterial color={wallColor} roughnessMap={plasterRough} roughness={0.86} />
            </mesh>
            <mesh position={[wallX, H1 - 0.34, windowCenterZ]} receiveShadow>
              <boxGeometry args={[T, 0.68, windowLen]} />
              <meshStandardMaterial color={wallColor} roughnessMap={plasterRough} roughness={0.86} />
            </mesh>
            <RoundedBox args={[0.24, 0.045, windowLen - 0.2]} radius={0.01} position={[wallX + sillOffset, 1.14, windowCenterZ]} receiveShadow>
              <meshStandardMaterial map={woodSecondaryTex.map} roughness={0.62} />
            </RoundedBox>
            <mesh position={[wallX - side * 0.02, 2.02, windowCenterZ]}>
              <boxGeometry args={[0.024, 1.78, windowLen - 0.3]} />
              <meshPhysicalMaterial
                color={lighting.windowGlowColor}
                roughness={0.06}
                metalness={0.08}
                clearcoat={1}
                clearcoatRoughness={0.05}
                transparent
                opacity={0.3}
                depthWrite={false}
              />
            </mesh>
            {Array.from({ length: 5 }).map((_, i) => {
              const zPos = windowCenterZ - (windowLen - 0.4) / 2 + (i / 4) * (windowLen - 0.4);
              return (
                <mesh key={`m1-${side}-${i}`} position={[wallX - side * 0.03, 2.02, zPos]}>
                  <boxGeometry args={[0.075, 1.82, 0.06]} />
                  <meshStandardMaterial map={woodSecondaryTex.map} roughness={0.65} />
                </mesh>
              );
            })}
          </group>
        );
      })}

      {/* Floor 1 Front Glass Storefront (hidden only when isolating Floor 1 from above) */}
      {showFloor2 && (
        <group position={[0, 0, L / 2]}>
          {[-1, 1].map((side) => {
            const bayW = (W - 2.1) / 2;
            const centerX = side * (1.05 + bayW / 2);
            return (
              <group key={side}>
                <RoundedBox args={[bayW, 0.88, T + 0.02]} radius={0.02} position={[centerX, 0.44, 0]}>
                  <meshStandardMaterial map={woodPrimaryTex.map} roughness={0.64} />
                </RoundedBox>
                <mesh position={[centerX, 1.88, 0]}>
                  <boxGeometry args={[bayW - 0.1, 1.98, 0.024]} />
                  <meshPhysicalMaterial
                    color={lighting.windowGlowColor}
                    roughness={0.05}
                    metalness={0.08}
                    clearcoat={1}
                    clearcoatRoughness={0.05}
                    transparent
                    opacity={0.28}
                    depthWrite={false}
                  />
                </mesh>
              </group>
            );
          })}
          <mesh position={[0, H1 - 0.36, 0]}>
            <boxGeometry args={[W + T * 2, 0.72, T]} />
            <meshStandardMaterial map={woodPrimaryTex.map} roughness={0.64} />
          </mesh>
          <RoundedBox args={[0.12, H1 - 0.5, 0.16]} radius={0.015} position={[-1.05, (H1 - 0.5) / 2, 0]}>
            <meshStandardMaterial map={woodSecondaryTex.map} roughness={0.62} />
          </RoundedBox>
          <RoundedBox args={[0.12, H1 - 0.5, 0.16]} radius={0.015} position={[1.05, (H1 - 0.5) / 2, 0]}>
            <meshStandardMaterial map={woodSecondaryTex.map} roughness={0.62} />
          </RoundedBox>
          <RoundedBox args={[1.45, 0.014, 0.62]} radius={0.008} position={[0, 0.018, -0.38]} receiveShadow>
            <meshStandardMaterial map={matFabric.map} bumpMap={matFabric.bumpMap} bumpScale={0.005} roughness={0.95} />
          </RoundedBox>
        </group>
      )}

      {/* Interior Oak & Glass Staircase to Floor 2 */}
      <StaircaseAssembly
        width={W}
        woodPrimary={woodPrimaryTex}
        woodSecondary={woodSecondaryTex}
        metalAccent={theme.metalAccent}
      />

      {/* Floor 1 Hanging Plants & Edison String Lights (hidden during Floor 1 cutaway) */}
      {showFloor2 && (
        <>
          <HangingPlant position={[-W * 0.14, H1 - 0.87, L * 0.24]} leafColor="#6E9E69" />
          <HangingPlant position={[W * 0.08, H1 - 0.87, L * 0.04]} leafColor="#5E8E5B" />
          <HangingPlant position={[-W * 0.12, H1 - 0.87, -L * 0.18]} leafColor="#78A772" />
          {!isCutaway && <StringLights active={lighting.lampsOn} width={W} length={L} ceilingY={H1} />}
        </>
      )}

      {/* ==================== FLOOR 2 (Dine-In Cafe Lounge & Balcony) ==================== */}
      {showFloor2 && (
        <group name="Floor2Architecture">
          {/* Floor 2 Structural Slab (3 pieces leaving stairwell opening clear!) */}
          <mesh position={[mainSlabCenterX, H1 - 0.11, 0]} receiveShadow castShadow>
            <boxGeometry args={[mainSlabW, 0.16, L]} />
            <meshStandardMaterial color={theme.ceilingColor} roughnessMap={plasterRough} roughness={0.88} />
          </mesh>
          <mesh position={[rightStripCenterX, H1 - 0.11, frontSlabCenterZ]} receiveShadow castShadow>
            <boxGeometry args={[rightStripW, 0.16, frontSlabLen]} />
            <meshStandardMaterial color={theme.ceilingColor} roughnessMap={plasterRough} roughness={0.88} />
          </mesh>
          <mesh position={[rightStripCenterX, H1 - 0.11, rearLandingCenterZ]} receiveShadow castShadow>
            <boxGeometry args={[rightStripW, 0.16, rearLandingLen]} />
            <meshStandardMaterial color={theme.ceilingColor} roughnessMap={plasterRough} roughness={0.88} />
          </mesh>

          {/* Floor 2 Warm Oak Top Flooring matching the cutout */}
          <mesh position={[mainSlabCenterX, H1 - 0.008, 0]} receiveShadow>
            <boxGeometry args={[mainSlabW, 0.02, L]} />
            <meshPhysicalMaterial
              map={woodFloorA.map}
              roughnessMap={woodFloorA.roughnessMap}
              roughness={0.56}
              clearcoat={0.14}
              polygonOffset
              polygonOffsetFactor={-1}
              polygonOffsetUnits={-1}
            />
          </mesh>
          <mesh position={[rightStripCenterX, H1 - 0.008, frontSlabCenterZ]} receiveShadow>
            <boxGeometry args={[rightStripW, 0.02, frontSlabLen]} />
            <meshPhysicalMaterial
              map={woodFloorB.map}
              roughnessMap={woodFloorB.roughnessMap}
              roughness={0.58}
              clearcoat={0.12}
              polygonOffset
              polygonOffsetFactor={-1}
              polygonOffsetUnits={-1}
            />
          </mesh>
          <mesh position={[rightStripCenterX, H1 - 0.008, rearLandingCenterZ]} receiveShadow>
            <boxGeometry args={[rightStripW, 0.02, rearLandingLen]} />
            <meshPhysicalMaterial
              map={woodFloorB.map}
              roughnessMap={woodFloorB.roughnessMap}
              roughness={0.58}
              clearcoat={0.12}
              polygonOffset
              polygonOffsetFactor={-1}
              polygonOffsetUnits={-1}
            />
          </mesh>

          {/* Floor 2 Stairwell Safety Glass & Oak Guardrail */}
          <group position={[0, H1, 0]}>
            <mesh position={[stairHoleMinX, 0.5, (stairs.startZ + stairs.endZ) / 2]}>
              <boxGeometry args={[0.025, 0.96, Math.abs(stairs.startZ - stairs.endZ)]} />
              <meshPhysicalMaterial color="#E5F4FA" roughness={0.06} metalness={0.08} clearcoat={1} clearcoatRoughness={0.05} transparent opacity={0.3} depthWrite={false} />
            </mesh>
            <mesh position={[stairHoleMinX, 0.99, (stairs.startZ + stairs.endZ) / 2]}>
              <boxGeometry args={[0.065, 0.05, Math.abs(stairs.startZ - stairs.endZ) + 0.08]} />
              <meshStandardMaterial map={woodSecondaryTex.map} roughness={0.55} />
            </mesh>
            <mesh position={[rightStripCenterX, 0.5, stairs.startZ]}>
              <boxGeometry args={[rightStripW, 0.96, 0.025]} />
              <meshPhysicalMaterial color="#E5F4FA" roughness={0.06} metalness={0.08} clearcoat={1} clearcoatRoughness={0.05} transparent opacity={0.3} depthWrite={false} />
            </mesh>
            <mesh position={[rightStripCenterX, 0.99, stairs.startZ]}>
              <boxGeometry args={[rightStripW, 0.05, 0.065]} />
              <meshStandardMaterial map={woodSecondaryTex.map} roughness={0.55} />
            </mesh>
          </group>

          {/* Floor 2 Woven Rug */}
          <RoundedBox args={[Math.min(2.0, mainSlabW * 0.48), 0.012, rugLength * 0.85]} radius={0.005} position={[-W * 0.14, H1 + 0.016, -0.4]} receiveShadow>
            <meshStandardMaterial map={rugFabric.map} bumpMap={rugFabric.bumpMap} bumpScale={0.004} roughness={0.92} />
          </RoundedBox>

          {/* Floor 2 Back Wall + Cozy Cafe Neon/Timber Sign */}
          <mesh position={[0, H1 + H2 / 2, -L / 2]} receiveShadow castShadow>
            <boxGeometry args={[W + T * 2, H2, T]} />
            <meshStandardMaterial color={wallColor} roughnessMap={plasterRough} roughness={0.86} />
          </mesh>
          <Text
            position={[-W * 0.1, H1 + 2.45, -L / 2 + T / 2 + 0.03]}
            fontSize={0.16}
            color={theme.woodSecondary}
            anchorX="center"
            anchorY="middle"
            letterSpacing={0.06}
          >
            LẦU 2 · LOUNGE &amp; THƯ VIỆN
          </Text>

          {/* Floor 2 Left & Right Panoramic Window Walls */}
          {[-1, 1].map((side) => {
            const wallX = side * (W / 2);
            return (
              <group key={`f2-wall-${side}`}>
                <mesh position={[wallX, H1 + H2 / 2, -L * 0.25]} receiveShadow castShadow>
                  <boxGeometry args={[T, H2, L * 0.5]} />
                  <meshStandardMaterial color={wallColor} roughnessMap={plasterRough} roughness={0.86} />
                </mesh>
                <mesh position={[wallX, H1 + 0.48, L * 0.25]} receiveShadow castShadow>
                  <boxGeometry args={[T, 0.96, L * 0.5]} />
                  <meshStandardMaterial color={wallColor} roughnessMap={plasterRough} roughness={0.86} />
                </mesh>
                <mesh position={[wallX, H1 + H2 - 0.28, L * 0.25]} receiveShadow>
                  <boxGeometry args={[T, 0.56, L * 0.5]} />
                  <meshStandardMaterial color={wallColor} roughnessMap={plasterRough} roughness={0.86} />
                </mesh>
                <mesh position={[wallX - side * 0.02, H1 + 1.9, L * 0.25]}>
                  <boxGeometry args={[0.024, 1.88, L * 0.46]} />
                  <meshPhysicalMaterial
                    color={lighting.windowGlowColor}
                    roughness={0.06}
                    metalness={0.08}
                    clearcoat={1}
                    clearcoatRoughness={0.05}
                    transparent
                    opacity={0.3}
                    depthWrite={false}
                  />
                </mesh>
              </group>
            );
          })}

          {/* Floor 2 Front Balcony Wall & French Double Doors */}
          <group position={[0, H1, L / 2]}>
            {[-1, 1].map((side) => {
              const bayW = (W - 2.1) / 2;
              const centerX = side * (1.05 + bayW / 2);
              return (
                <group key={side}>
                  <RoundedBox args={[bayW, 0.85, T + 0.02]} radius={0.02} position={[centerX, 0.425, 0]}>
                    <meshStandardMaterial color={wallColor} roughness={0.86} />
                  </RoundedBox>
                  <mesh position={[centerX, 1.82, 0]}>
                    <boxGeometry args={[bayW - 0.12, 1.95, 0.024]} />
                    <meshPhysicalMaterial color={lighting.windowGlowColor} roughness={0.05} metalness={0.08} clearcoat={1} clearcoatRoughness={0.05} transparent opacity={0.28} depthWrite={false} />
                  </mesh>
                </group>
              );
            })}
            <mesh position={[0, H2 - 0.34, 0]}>
              <boxGeometry args={[W + T * 2, 0.68, T]} />
              <meshStandardMaterial color={wallColor} roughness={0.86} />
            </mesh>
            <RoundedBox args={[0.12, H2 - 0.5, 0.16]} radius={0.015} position={[-1.05, (H2 - 0.5) / 2, 0]}>
              <meshStandardMaterial map={woodSecondaryTex.map} roughness={0.62} />
            </RoundedBox>
            <RoundedBox args={[0.12, H2 - 0.5, 0.16]} radius={0.015} position={[1.05, (H2 - 0.5) / 2, 0]}>
              <meshStandardMaterial map={woodSecondaryTex.map} roughness={0.62} />
            </RoundedBox>
          </group>

          {/* Floor 2 Ceiling & Exposed Skylight Rafters (visible when roof is on, lifted in "Bỏ mái (Lầu 2)") */}
          {showRoof && (
            <group>
              <mesh position={[0, ROOF_Y, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <planeGeometry args={[W + T * 2, L + T * 2]} />
                <meshStandardMaterial color={theme.ceilingColor} roughnessMap={plasterRough} roughness={0.92} />
              </mesh>
              {Array.from({ length: rafterCount }).map((_, i) => {
                const zBeam = THREE.MathUtils.lerp(-L / 2 + 1.2, L / 2 - 1.2, i / (rafterCount - 1));
                return (
                  <RoundedBox key={`beam2-${i}`} args={[W, 0.15, 0.14]} radius={0.012} position={[0, ROOF_Y - 0.08, zBeam]} castShadow>
                    <meshStandardMaterial map={woodSecondaryTex.map} roughness={0.68} />
                  </RoundedBox>
                );
              })}
            </group>
          )}

          {/* Floor 2 Hanging Plants & Edison String Lights (attached to roof rafters) */}
          {showRoof && (
            <>
              <HangingPlant position={[-W * 0.16, ROOF_Y - 0.68, L * 0.2]} leafColor="#78A772" />
              <HangingPlant position={[W * 0.12, ROOF_Y - 0.68, -L * 0.15]} leafColor="#649361" />
              <StringLights active={lighting.lampsOn} width={W} length={L} ceilingY={ROOF_Y} />
            </>
          )}
        </group>
      )}

      {/* Real Framed Photography Gallery & Logo Medallion */}
      <Suspense fallback={null}>
        <RealPhotoDecorLayer
          width={W}
          length={L}
          wallThickness={T}
          frameColor={theme.woodSecondary}
          showFloor2={showFloor2}
          lampsOn={lighting.lampsOn}
          woodMap={woodPrimaryTex.map}
        />
      </Suspense>
    </group>
  );
}
