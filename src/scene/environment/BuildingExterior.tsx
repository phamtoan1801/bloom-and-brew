import { Suspense, useEffect, useMemo, useRef } from 'react';
import { RoundedBox, Text, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { LIGHTING_PRESETS } from '../../config/lightingPresets';
import { getEffectiveShopDimensions } from '../../config/shopDimensions';
import { THEME_PRESETS } from '../../config/themes';
import {
  getAwningStripeTexture,
  getRoofShingleTexture,
  getWoodTextureSet,
} from '../../engine/proceduralTextures';
import { BALCONY_DEPTH, FLOOR2_ELEVATION } from '../../engine/spatialNavigation';
import { useLayoutStore } from '../../stores/useLayoutStore';
import { useNavigationStore } from '../../stores/useNavigationStore';
import { useSceneStore } from '../../stores/useSceneStore';
import { HotspotMarker } from '../interaction/HotspotMarker';
import { InstancedShelfBlooms } from '../zones/FlowerMesh';

function BladeLogoSign({ position, active }: { position: [number, number, number]; active: boolean }) {
  const logoTex = useTexture('/images/brand/logo-main.jpg');
  useMemo(() => {
    logoTex.colorSpace = THREE.SRGBColorSpace;
    logoTex.needsUpdate = true;
  }, [logoTex]);

  return (
    <group position={position}>
      <mesh position={[-0.22, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.018, 0.018, 0.55, 8]} />
        <meshStandardMaterial color="#3A2D28" metalness={0.65} roughness={0.35} />
      </mesh>
      <mesh position={[0.12, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.38, 0.38, 0.08, 24]} />
        <meshStandardMaterial color="#3A2D28" metalness={0.55} roughness={0.35} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[0.12, 0, side * 0.042]}
          rotation={[0, side === 1 ? 0 : Math.PI, 0]}
        >
          <circleGeometry args={[0.34, 24]} />
          <meshStandardMaterial
            map={logoTex}
            emissive="#FFF3DC"
            emissiveIntensity={active ? 0.38 : 0.06}
            roughness={0.35}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Complete Inside-Out Building Architecture:
 * - Mansard tiled roof + chimney (hidden in overview cutaway)
 * - Exterior cornices, striped cafe storefront awning, illuminated double-sided Blade Logo sign
 * - Cantilevered 2nd-floor Balcony with iron balustrade, instanced flower boxes, and 2 romantic Bistro Tables
 * - Storefront Sidewalk Vignette: Flower cart, vintage pastel bicycle, A-frame chalkboard, 2 patio parasol tables
 */
export function BuildingExterior() {
  const themeId = useSceneStore((s) => s.themeId);
  const timeOfDay = useSceneStore((s) => s.timeOfDay);
  const viewFloor = useSceneStore((s) => s.viewFloor);
  const navMode = useNavigationStore((s) => s.mode);
  const activeLayout = useLayoutStore((s) => s.activeLayout);

  const theme = THEME_PRESETS[themeId];
  const lighting = LIGHTING_PRESETS[timeOfDay];
  const dims = useMemo(() => getEffectiveShopDimensions(activeLayout), [activeLayout]);

  const isCutaway = navMode === 'overview';
  const showFloor2 = !(isCutaway && viewFloor === 'floor1');
  const showRoof = !isCutaway || viewFloor === 'all';

  const { width: W, length: L } = dims;
  const ROOF_Y = FLOOR2_ELEVATION + 3.4;
  const ROOF_SLOPE_ANGLE = 0.42;
  const roofRidgeH = (W / 2) * Math.tan(ROOF_SLOPE_ANGLE);
  const roofSlopeLen = (W / 2 + 0.48) / Math.cos(ROOF_SLOPE_ANGLE);

  const gableGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-W / 2 - 0.14, 0);
    shape.lineTo(W / 2 + 0.14, 0);
    shape.lineTo(0, roofRidgeH + 0.06);
    shape.closePath();
    const geom = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: false });
    geom.translate(0, 0, -0.08);
    return geom;
  }, [W, roofRidgeH]);

  useEffect(() => {
    return () => {
      gableGeometry.dispose();
    };
  }, [gableGeometry]);

  const woodPrimary = useMemo(() => getWoodTextureSet(theme.woodPrimary), [theme.woodPrimary]);
  const woodSecondary = useMemo(() => getWoodTextureSet(theme.woodSecondary), [theme.woodSecondary]);
  const awningStripeTex = useMemo(() => getAwningStripeTexture('#FAF3EB', '#E291A0', 10), []);
  const roofShingleTex = useMemo(() => getRoofShingleTexture(), []);

  const balconySpindlesRef = useRef<THREE.InstancedMesh>(null);
  const battensRef = useRef<THREE.InstancedMesh>(null);
  const sidewalkPotsRef = useRef<THREE.InstancedMesh>(null);
  const balChairSeatsRef = useRef<THREE.InstancedMesh>(null);
  const balChairStemsRef = useRef<THREE.InstancedMesh>(null);
  const balChairBacksRef = useRef<THREE.InstancedMesh>(null);
  const balW = W - 0.4;
  const balZ = L / 2 + BALCONY_DEPTH;

  const spindlePositions = useMemo(() => {
    const pts: Array<[number, number, number]> = [];
    const frontCount = Math.max(12, Math.round(balW * 4));
    for (let i = 0; i <= frontCount; i++) {
      const x = THREE.MathUtils.lerp(-balW / 2, balW / 2, i / frontCount);
      pts.push([x, FLOOR2_ELEVATION + 0.5, balZ]);
    }
    const sideCount = 5;
    for (let i = 1; i < sideCount; i++) {
      const z = THREE.MathUtils.lerp(L / 2, balZ, i / sideCount);
      pts.push([-balW / 2, FLOOR2_ELEVATION + 0.5, z]);
      pts.push([balW / 2, FLOOR2_ELEVATION + 0.5, z]);
    }
    return pts;
  }, [balW, balZ, L]);

  const balconyTables = useMemo(
    () => [
      { id: 'balcony_left', x: -Math.min(2.1, balW * 0.3), label: 'Bàn Ban Công Ngắm Phố Trái' },
      { id: 'balcony_center', x: 0, label: 'Bàn Ban Công Ngắm Phố Giữa' },
      { id: 'balcony_right', x: Math.min(2.1, balW * 0.3), label: 'Bàn Ban Công Ngắm Phố Phải' },
    ],
    [balW],
  );

  const leftSidewalkPots = useMemo<Array<[number, number, number]>>(
    () => [
      [-W / 2 + 0.52, 0, L / 2 + 0.42],
      [-W / 2 + 0.88, 0, L / 2 + 0.44],
      [-W / 2 + 1.24, 0, L / 2 + 0.42],
      [-W / 2 + 1.6, 0, L / 2 + 0.44],
    ],
    [W, L],
  );

  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (balconySpindlesRef.current) {
      spindlePositions.forEach((pos, idx) => {
        dummy.position.set(...pos);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        balconySpindlesRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      balconySpindlesRef.current.instanceMatrix.needsUpdate = true;
      balconySpindlesRef.current.computeBoundingSphere();
    }

    if (battensRef.current) {
      const parentMat = new THREE.Matrix4();
      const childMat = new THREE.Matrix4();
      const outMat = new THREE.Matrix4();
      const quat = new THREE.Quaternion();
      const pos = new THREE.Vector3();
      const scl = new THREE.Vector3(roofSlopeLen - 0.04, 0.035, 0.07);
      let idx = 0;

      for (const side of [-1, 1]) {
        parentMat.makeRotationZ(side === -1 ? ROOF_SLOPE_ANGLE : -ROOF_SLOPE_ANGLE);
        parentMat.setPosition(0, roofRidgeH + 0.06, 0);
        for (const rIdx of [-2, -1, 0, 1, 2]) {
          pos.set(side * (roofSlopeLen / 2 - 0.04), 0.075, rIdx * (L * 0.22));
          childMat.compose(pos, quat, scl);
          outMat.multiplyMatrices(parentMat, childMat);
          battensRef.current.setMatrixAt(idx++, outMat);
        }
      }
      battensRef.current.instanceMatrix.needsUpdate = true;
      battensRef.current.computeBoundingSphere();
    }

    if (sidewalkPotsRef.current) {
      leftSidewalkPots.forEach((p, idx) => {
        dummy.position.set(p[0], 0.1, p[2]);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        sidewalkPotsRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      sidewalkPotsRef.current.instanceMatrix.needsUpdate = true;
      sidewalkPotsRef.current.computeBoundingSphere();
    }

    if (showFloor2 && balChairSeatsRef.current && balChairStemsRef.current && balChairBacksRef.current) {
      const cMat = new THREE.Matrix4();
      const pMat = new THREE.Matrix4();
      const outMat = new THREE.Matrix4();
      const quat = new THREE.Quaternion();
      const pos = new THREE.Vector3();
      const one = new THREE.Vector3(1, 1, 1);
      let cIdx = 0;

      for (const tb of balconyTables) {
        for (const [cx, rotY] of [
          [-0.46, Math.PI / 2],
          [0.46, -Math.PI / 2],
        ] as const) {
          cMat.makeRotationY(rotY);
          cMat.setPosition(tb.x + cx, FLOOR2_ELEVATION, L / 2 + 0.92);

          pos.set(0, 0.44, 0);
          pMat.compose(pos, quat, one);
          outMat.multiplyMatrices(cMat, pMat);
          balChairSeatsRef.current.setMatrixAt(cIdx, outMat);

          pos.set(0, 0.22, 0);
          pMat.compose(pos, quat, one);
          outMat.multiplyMatrices(cMat, pMat);
          balChairStemsRef.current.setMatrixAt(cIdx, outMat);

          pos.set(0, 0.68, -0.14);
          pMat.compose(pos, quat, one);
          outMat.multiplyMatrices(cMat, pMat);
          balChairBacksRef.current.setMatrixAt(cIdx, outMat);
          cIdx++;
        }
      }
      for (const m of [balChairSeatsRef.current, balChairStemsRef.current, balChairBacksRef.current]) {
        m.instanceMatrix.needsUpdate = true;
        m.computeBoundingSphere();
      }
    }
  }, [spindlePositions, roofSlopeLen, roofRidgeH, ROOF_SLOPE_ANGLE, L, leftSidewalkPots, balconyTables, showFloor2, showRoof]);

  // Batch all exterior decorative flowers (balcony boxes + cart + bike + patio tables + overflowing left entrance pots) in ONE InstancedShelfBlooms call!
  const exteriorBouquets = useMemo(() => {
    const bikeX = W / 2 - 0.65;
    const bikeZ = L / 2 + 0.95;
    const bikeRotY = -0.18;
    const basketLocalX = 0.42;
    const basketWorldX = bikeX + basketLocalX * Math.cos(bikeRotY);
    const basketWorldZ = bikeZ - basketLocalX * Math.sin(bikeRotY);

    const list: Array<{
      position: [number, number, number];
      colorHex: string;
      secondaryHex: string;
      species?: 'rose' | 'tulip' | 'sunflower' | 'daisy' | 'lavender' | 'hydrangea';
      scale?: number;
    }> = [
      // Flower cart buckets (cart at x = -W/2 + 0.72, z = L/2 + 1.45)
      { position: [-W / 2 + 0.4, 0.62, L / 2 + 1.45], colorHex: '#F2BD39', secondaryHex: '#5C3A21', species: 'sunflower' },
      { position: [-W / 2 + 0.72, 0.62, L / 2 + 1.45], colorHex: '#F49A7A', secondaryHex: '#FDE2D2', species: 'tulip' },
      { position: [-W / 2 + 1.04, 0.62, L / 2 + 1.45], colorHex: '#9B82C9', secondaryHex: '#D4C6EE', species: 'lavender' },
      // Vintage bicycle front basket exact world position
      { position: [basketWorldX, 0.76, basketWorldZ], colorHex: '#E88B9C', secondaryHex: '#F9D6DC', species: 'rose', scale: 0.9 },
      // Patio umbrella table bud vases (offset cleanly from center umbrella pole onto tabletop y=0.74)
      { position: [-W / 2 + 2.2, 0.74, L / 2 + 2.95], colorHex: '#FFFDF7', secondaryHex: '#F5C443', species: 'daisy', scale: 0.68 },
      { position: [W / 2 - 1.0, 0.74, L / 2 + 2.95], colorHex: '#E88B9C', secondaryHex: '#F9D6DC', species: 'rose', scale: 0.68 },
      // Overflowing left entrance terracotta pots neatly tucked along the storefront wall
      { position: [-W / 2 + 0.52, 0.14, L / 2 + 0.42], colorHex: '#E88B9C', secondaryHex: '#F9D6DC', species: 'rose', scale: 1.02 },
      { position: [-W / 2 + 0.88, 0.14, L / 2 + 0.44], colorHex: '#F49A7A', secondaryHex: '#FDE2D2', species: 'tulip', scale: 0.96 },
      { position: [-W / 2 + 1.24, 0.14, L / 2 + 0.42], colorHex: '#F2BD39', secondaryHex: '#5C3A21', species: 'sunflower', scale: 1.02 },
      { position: [-W / 2 + 1.6, 0.14, L / 2 + 0.44], colorHex: '#8EBDE0', secondaryHex: '#D7ECF9', species: 'hydrangea', scale: 0.95 },
    ];
    if (showFloor2) {
      [-balW * 0.32, 0, balW * 0.32].forEach((xBox, idx) => {
        list.push({
          position: [xBox, FLOOR2_ELEVATION + 0.86, balZ + 0.14],
          colorHex: idx === 1 ? '#8EBDE0' : '#E88B9C',
          secondaryHex: idx === 1 ? '#D7ECF9' : '#F9D6DC',
          species: idx === 1 ? 'hydrangea' : 'rose',
        });
      });
      balconyTables.forEach((tb) => {
        list.push({
          position: [tb.x, FLOOR2_ELEVATION + 0.75, L / 2 + 0.92],
          colorHex: '#E88B9C',
          secondaryHex: '#F9D6DC',
          species: 'rose',
          scale: 0.62,
        });
      });
    }
    return list;
  }, [W, L, balW, balZ, showFloor2, balconyTables]);

  return (
    <group name="BuildingExterior">
      {/* Horizontal stone belt cornice around exterior perimeter only (never crossing interior Floor 2) */}
      <group name="ExteriorBeltCornice">
        {[-1, 1].map((zSide) => (
          <mesh
            key={`cornice-z-${zSide}`}
            position={[0, FLOOR2_ELEVATION - 0.11, zSide * (L / 2 + 0.12)]}
            receiveShadow
          >
            <boxGeometry args={[W + 0.44, 0.14, 0.16]} />
            <meshStandardMaterial color={theme.trimColor} roughness={0.78} />
          </mesh>
        ))}
        {[-1, 1].map((xSide) => (
          <mesh
            key={`cornice-x-${xSide}`}
            position={[xSide * (W / 2 + 0.12), FLOOR2_ELEVATION - 0.11, 0]}
            receiveShadow
          >
            <boxGeometry args={[0.16, 0.14, L + 0.12]} />
            <meshStandardMaterial color={theme.trimColor} roughness={0.78} />
          </mesh>
        ))}
      </group>

      {/* Corner masonry pilasters on front facade */}
      {[-1, 1].map((side) => (
        <RoundedBox
          key={`pil-${side}`}
          args={[0.26, showFloor2 ? ROOF_Y : FLOOR2_ELEVATION, 0.26]}
          radius={0.02}
          position={[side * (W / 2 + 0.04), (showFloor2 ? ROOF_Y : FLOOR2_ELEVATION) / 2, L / 2 + 0.04]}
          castShadow
        >
          <meshStandardMaterial color={theme.trimColor} roughness={0.82} />
        </RoundedBox>
      ))}

      {/* Complete Boutique Pitched Mansard Roof + Skylight + Dormer + Chimney (hidden only when lifting roof in overview) */}
      {showRoof && (
        <group name="RoofAssembly" position={[0, ROOF_Y, 0]}>
          {/* Terracotta Shingle Slopes meeting cleanly at the ridge apex */}
          <group position={[0, roofRidgeH + 0.06, 0]}>
            {/* Left Pitched Roof Slope */}
            <group rotation={[0, 0, ROOF_SLOPE_ANGLE]}>
              <mesh position={[-roofSlopeLen / 2 + 0.04, 0, 0]} castShadow receiveShadow>
                <boxGeometry args={[roofSlopeLen, 0.14, L + 1.0]} />
                <meshPhysicalMaterial map={roofShingleTex} roughness={0.72} clearcoat={0.08} />
              </mesh>
            </group>

            {/* Right Pitched Roof Slope */}
            <group rotation={[0, 0, -ROOF_SLOPE_ANGLE]}>
              <mesh position={[roofSlopeLen / 2 - 0.04, 0, 0]} castShadow receiveShadow>
                <boxGeometry args={[roofSlopeLen, 0.14, L + 1.0]} />
                <meshPhysicalMaterial map={roofShingleTex} roughness={0.72} clearcoat={0.08} />
              </mesh>
            </group>
          </group>

          {/* Batched roof battens (1 draw call instead of 10) */}
          <instancedMesh ref={battensRef} args={[undefined, undefined, 10]} frustumCulled={false}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#874231" roughness={0.8} />
          </instancedMesh>

          {/* Architectural Timber Ridge Beam & Glowing Conservatory Glass Skylight */}
          <RoundedBox args={[0.26, 0.2, L + 1.08]} radius={0.03} position={[0, roofRidgeH + 0.1, 0]}>
            <meshStandardMaterial color="#6D392B" roughness={0.72} />
          </RoundedBox>
          <group position={[0, roofRidgeH + 0.08, 0]}>
            <RoundedBox
              args={[1.62, 0.12, L * 0.48 + 0.14]}
              radius={0.02}
              position={[0, 0.02, 0]}
              castShadow
            >
              <meshStandardMaterial map={woodSecondary.map} roughness={0.62} />
            </RoundedBox>
            <mesh position={[0, 0.09, 0]}>
              <boxGeometry args={[1.38, 0.12, L * 0.48]} />
              <meshPhysicalMaterial
                color="#FFE5AE"
                emissive="#FFB95C"
                emissiveIntensity={lighting.lampsOn ? 1.15 : 0.12}
                roughness={0.14}
                clearcoat={0.9}
                transparent
                opacity={0.78}
              />
            </mesh>
            {[-1, 0, 1].map((rib) => (
              <mesh key={`sk-rib-${rib}`} position={[0, 0.155, rib * (L * 0.15)]}>
                <boxGeometry args={[1.44, 0.035, 0.06]} />
                <meshStandardMaterial map={woodSecondary.map} roughness={0.58} />
              </mesh>
            ))}
          </group>

          {/* Dark Bronze Eaves Fascia & Rain Gutters on Left & Right Sides */}
          {[-1, 1].map((side) => (
            <mesh
              key={`gutter-${side}`}
              position={[side * (W / 2 + 0.42), -0.44 * Math.tan(ROOF_SLOPE_ANGLE) + 0.04, 0]}
            >
              <boxGeometry args={[0.1, 0.12, L + 1.04]} />
              <meshStandardMaterial color="#463732" metalness={0.45} roughness={0.45} />
            </mesh>
          ))}

          {/* Solid Front & Rear Gable Triangle Walls */}
          {[-L / 2, L / 2].map((zEnd, idx) => (
            <mesh key={`gable-${idx}`} geometry={gableGeometry} position={[0, 0, zEnd]} castShadow receiveShadow>
              <meshStandardMaterial color={theme.wallColor} roughness={0.86} />
            </mesh>
          ))}

          {/* Front Street-Facing Circular Rose Window & Oak Trim on Gable */}
          <group position={[0, roofRidgeH * 0.44, L / 2 + 0.09]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.42, 0.42, 0.06, 24]} />
              <meshStandardMaterial map={woodSecondary.map} roughness={0.55} />
            </mesh>
            <mesh position={[0, 0, 0.018]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.33, 0.33, 0.05, 22]} />
              <meshStandardMaterial
                color="#FFF0C8"
                emissive="#FFB95C"
                emissiveIntensity={lighting.lampsOn ? 1.35 : 0.14}
                roughness={0.22}
              />
            </mesh>
            <mesh position={[0, 0, 0.048]}>
              <boxGeometry args={[0.66, 0.045, 0.025]} />
              <meshStandardMaterial map={woodSecondary.map} roughness={0.55} />
            </mesh>
            <mesh position={[0, 0, 0.048]}>
              <boxGeometry args={[0.045, 0.66, 0.025]} />
              <meshStandardMaterial map={woodSecondary.map} roughness={0.55} />
            </mesh>
          </group>

          {/* Warm Brick Chimney Stack with Stone Cap */}
          <group position={[W * 0.28, roofRidgeH * 0.72, -L * 0.24]}>
            <RoundedBox args={[0.56, 1.35, 0.56]} radius={0.02} position={[0, 0.42, 0]} castShadow>
              <meshStandardMaterial color="#9C5D49" roughness={0.86} />
            </RoundedBox>
            <RoundedBox args={[0.68, 0.12, 0.68]} radius={0.02} position={[0, 1.12, 0]} castShadow>
              <meshStandardMaterial color={theme.trimColor} roughness={0.78} />
            </RoundedBox>
          </group>
        </group>
      )}

      {/* Striped boutique storefront awning (1 draw call via procedural stripe texture!) */}
      <group position={[0, 3.16, L / 2 + 0.66]} rotation={[0.28, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[W - 0.3, 0.045, 1.32]} />
          <meshStandardMaterial map={awningStripeTex} roughness={0.85} />
        </mesh>
        <mesh position={[0, -0.08, 0.65]}>
          <boxGeometry args={[W - 0.3, 0.16, 0.03]} />
          <meshStandardMaterial color="#D97E8F" roughness={0.85} />
        </mesh>
      </group>

      {/* Illuminated Round Brand Blade Sign */}
      <Suspense fallback={null}>
        <BladeLogoSign
          position={[-W / 2 - 0.42, 3.35, L / 2 + 0.22]}
          active={lighting.lampsOn}
        />
      </Suspense>

      {/* 2nd Floor Cantilevered Balcony */}
      {showFloor2 && (
        <group name="SecondFloorBalcony">
          <RoundedBox
            args={[balW, 0.16, BALCONY_DEPTH - 0.06]}
            radius={0.02}
            position={[0, FLOOR2_ELEVATION - 0.08, L / 2 + BALCONY_DEPTH / 2 + 0.03]}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial map={woodPrimary.map} roughness={0.62} clearcoat={0.1} />
          </RoundedBox>

          {[-balW * 0.38, 0, balW * 0.38].map((xC, i) => (
            <mesh key={i} position={[xC, FLOOR2_ELEVATION - 0.34, L / 2 + 0.45]} rotation={[0.45, 0, 0]}>
              <boxGeometry args={[0.14, 0.48, 0.72]} />
              <meshStandardMaterial map={woodSecondary.map} roughness={0.68} />
            </mesh>
          ))}

          <instancedMesh
            ref={balconySpindlesRef}
            args={[undefined, undefined, spindlePositions.length]}
            frustumCulled={false}
          >
            <cylinderGeometry args={[0.014, 0.014, 0.96, 6]} />
            <meshStandardMaterial color="#3A2E2A" metalness={0.65} roughness={0.35} />
          </instancedMesh>
          <mesh position={[0, FLOOR2_ELEVATION + 0.98, balZ]} castShadow>
            <boxGeometry args={[balW + 0.08, 0.055, 0.08]} />
            <meshStandardMaterial map={woodSecondary.map} roughness={0.55} />
          </mesh>
          {[-balW / 2, balW / 2].map((xRail, i) => (
            <mesh key={i} position={[xRail, FLOOR2_ELEVATION + 0.98, L / 2 + BALCONY_DEPTH / 2]}>
              <boxGeometry args={[0.08, 0.055, BALCONY_DEPTH]} />
              <meshStandardMaterial map={woodSecondary.map} roughness={0.55} />
            </mesh>
          ))}

          {/* Balcony Planter Boxes with rich dark soil beds */}
          {[-balW * 0.32, 0, balW * 0.32].map((xBox, idx) => (
            <group key={idx} position={[xBox, FLOOR2_ELEVATION + 0.88, balZ + 0.14]}>
              <RoundedBox args={[0.92, 0.18, 0.22]} radius={0.015}>
                <meshStandardMaterial color="#C88B68" roughness={0.78} />
              </RoundedBox>
              <mesh position={[0, 0.088, 0]}>
                <boxGeometry args={[0.84, 0.02, 0.16]} />
                <meshStandardMaterial color="#463022" roughness={0.95} />
              </mesh>
            </group>
          ))}

          {/* Warm brass balcony lanterns */}
          {[-1.25, 1.25].map((xL, i) => (
            <mesh key={i} position={[xL, FLOOR2_ELEVATION + 2.1, L / 2 + 0.12]}>
              <cylinderGeometry args={[0.075, 0.055, 0.16, 10]} />
              <meshStandardMaterial
                color="#FFF3CC"
                emissive={lighting.lampsOn ? '#FFB84D' : '#4A3A28'}
                emissiveIntensity={lighting.lampsOn ? 2.4 : 0.12}
                roughness={0.25}
              />
            </mesh>
          ))}

          {/* 3 Romantic Balcony Bistro Tables (synced with 2D Facade & Balcony) */}
          {balconyTables.map((tb) => (
            <group key={tb.id} position={[tb.x, FLOOR2_ELEVATION, L / 2 + 0.92]}>
              <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.34, 0.34, 0.04, 16]} />
                <meshPhysicalMaterial map={woodPrimary.map} roughness={0.5} clearcoat={0.25} />
              </mesh>
              <mesh position={[0, 0.8, 0]}>
                <cylinderGeometry args={[0.042, 0.052, 0.13, 12]} />
                <meshPhysicalMaterial color="#FAF3EB" roughness={0.24} clearcoat={0.5} />
              </mesh>
              <mesh position={[0, 0.36, 0]}>
                <cylinderGeometry args={[0.032, 0.048, 0.72, 8]} />
                <meshStandardMaterial color="#3A2E2A" metalness={0.6} roughness={0.35} />
              </mesh>
              <HotspotMarker
                position={[0, 1.18, 0]}
                label={`${tb.label} — Đặt bàn & Ngắm phố`}
                accentColor="#E88B9C"
                selection={{
                  kind: 'table',
                  instanceId: tb.id,
                  titleVi: tb.label,
                  seats: 2,
                  photoAngle: {
                    position: [tb.x * 0.8, FLOOR2_ELEVATION + 1.48, L / 2 + 0.35],
                    lookAt: [0, FLOOR2_ELEVATION + 0.9, L / 2 + 6.5],
                  },
                }}
              />
            </group>
          ))}

          {/* Batched 6 balcony bistro chairs (3 draw calls instead of 18) */}
          <instancedMesh ref={balChairSeatsRef} args={[undefined, undefined, 6]} castShadow frustumCulled={false}>
            <cylinderGeometry args={[0.16, 0.15, 0.04, 12]} />
            <meshStandardMaterial color="#E5C4A1" roughness={0.75} />
          </instancedMesh>
          <instancedMesh ref={balChairStemsRef} args={[undefined, undefined, 6]} frustumCulled={false}>
            <cylinderGeometry args={[0.025, 0.025, 0.44, 7]} />
            <meshStandardMaterial color="#3A2E2A" metalness={0.5} />
          </instancedMesh>
          <instancedMesh ref={balChairBacksRef} args={[undefined, undefined, 6]} frustumCulled={false}>
            <boxGeometry args={[0.28, 0.24, 0.035]} />
            <meshStandardMaterial color="#E5C4A1" roughness={0.75} />
          </instancedMesh>
        </group>
      )}

      {/* Storefront Sidewalk Props */}
      <group name="StorefrontSidewalkProps">
        {/* Overflowing terracotta flower pots along left storefront base (1 draw call) */}
        <instancedMesh ref={sidewalkPotsRef} args={[undefined, undefined, leftSidewalkPots.length]} frustumCulled={false}>
          <cylinderGeometry args={[0.12, 0.09, 0.2, 10]} />
          <meshStandardMaterial color="#C98463" roughness={0.68} />
        </instancedMesh>

        {/* Outdoor Flower Display Cart with front/rear axles */}
        <group position={[-W / 2 + 0.72, 0, L / 2 + 1.45]}>
          <RoundedBox args={[1.25, 0.1, 0.68]} radius={0.02} position={[0, 0.56, 0]} castShadow>
            <meshStandardMaterial map={woodPrimary.map} roughness={0.68} />
          </RoundedBox>
          {[0.34, -0.32].map((wz, zIdx) => (
            <group key={`cart-axle-${zIdx}`} position={[0, 0.24, wz]}>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.024, 0.024, 1.04, 8]} />
                <meshStandardMaterial color="#4A382B" roughness={0.65} metalness={0.35} />
              </mesh>
              {[-0.5, 0.5].map((wx, i) => (
                <mesh key={i} position={[wx, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.22, 0.22, 0.05, 14]} />
                  <meshStandardMaterial color="#6A4834" roughness={0.75} />
                </mesh>
              ))}
            </group>
          ))}
          {[-0.33, 0, 0.33].map((bx, i) => (
            <mesh key={i} position={[bx, 0.72, 0]}>
              <cylinderGeometry args={[0.1, 0.08, 0.22, 10]} />
              <meshStandardMaterial color="#B8C3C9" metalness={0.55} roughness={0.35} />
            </mesh>
          ))}
        </group>

        {/* Complete Vintage Pastel Bicycle with Attached Woven Flower Basket */}
        <group position={[W / 2 - 0.65, 0, L / 2 + 0.95]} rotation={[0, -0.18, 0]}>
          {[-0.38, 0.38].map((wx, i) => (
            <group key={i} position={[wx, 0.28, 0]}>
              <mesh>
                <torusGeometry args={[0.26, 0.025, 8, 20]} />
                <meshStandardMaterial color="#3A3532" roughness={0.6} />
              </mesh>
              <mesh>
                <torusGeometry args={[0.23, 0.01, 6, 18]} />
                <meshStandardMaterial color="#C8CFD4" metalness={0.65} roughness={0.3} />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.028, 0.028, 0.06, 10]} />
                <meshStandardMaterial color="#8E969B" metalness={0.7} roughness={0.28} />
              </mesh>
            </group>
          ))}
          {/* Frame diamond, fork, saddle & handlebars */}
          <mesh position={[-0.14, 0.42, 0]} rotation={[0, 0, -0.62]}>
            <cylinderGeometry args={[0.015, 0.015, 0.42, 8]} />
            <meshPhysicalMaterial color="#A8D1C6" roughness={0.35} clearcoat={0.4} />
          </mesh>
          <mesh position={[0.02, 0.42, 0]} rotation={[0, 0, 0.74]}>
            <cylinderGeometry args={[0.016, 0.016, 0.48, 8]} />
            <meshPhysicalMaterial color="#A8D1C6" roughness={0.35} clearcoat={0.4} />
          </mesh>
          <mesh position={[-0.08, 0.45, 0]} rotation={[0, 0, 0.25]}>
            <cylinderGeometry args={[0.016, 0.016, 0.46, 8]} />
            <meshPhysicalMaterial color="#A8D1C6" roughness={0.35} clearcoat={0.4} />
          </mesh>
          <mesh position={[0.06, 0.56, 0]} rotation={[0, 0, Math.PI / 2 - 0.08]}>
            <cylinderGeometry args={[0.015, 0.015, 0.4, 8]} />
            <meshPhysicalMaterial color="#A8D1C6" roughness={0.35} clearcoat={0.4} />
          </mesh>
          <RoundedBox args={[0.18, 0.05, 0.12]} radius={0.02} position={[-0.14, 0.69, 0]}>
            <meshStandardMaterial color="#7C4E32" roughness={0.7} />
          </RoundedBox>
          <mesh position={[0.31, 0.52, 0]} rotation={[0, 0, 0.25]}>
            <cylinderGeometry args={[0.016, 0.016, 0.54, 8]} />
            <meshPhysicalMaterial color="#A8D1C6" roughness={0.35} clearcoat={0.4} />
          </mesh>
          <mesh position={[0.24, 0.78, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.014, 0.014, 0.42, 8]} />
            <meshStandardMaterial color="#B8C2C7" metalness={0.7} roughness={0.3} />
          </mesh>
          <RoundedBox args={[0.22, 0.16, 0.26]} radius={0.02} position={[0.42, 0.66, 0]}>
            <meshStandardMaterial color="#C89F72" roughness={0.85} />
          </RoundedBox>
        </group>

        {/* Wooden A-Frame Menu Stand cleanly clear of bicycle & doorway */}
        <group position={[0.95, 0, L / 2 + 1.95]} rotation={[0, -0.22, 0]}>
          <mesh position={[0, 0.48, -0.1]} rotation={[0.22, 0, 0]}>
            <boxGeometry args={[0.56, 0.94, 0.035]} />
            <meshStandardMaterial color="#272D2A" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.48, 0.1]} rotation={[-0.22, 0, 0]}>
            <boxGeometry args={[0.56, 0.94, 0.035]} />
            <meshStandardMaterial map={woodSecondary.map} roughness={0.7} />
          </mesh>
          <Text
            position={[0, 0.54, 0.13]}
            rotation={[-0.22, 0, 0]}
            fontSize={0.041}
            color="#FFF7E6"
            anchorX="center"
            anchorY="middle"
            textAlign="center"
            maxWidth={0.5}
          >
            {'BLOOM & BREW\nLầu 1: Hoa & Order\nLầu 2: Cafe & Ban Công'}
          </Text>
        </group>

        {/* Two Sidewalk Patio Tables under Canvas Umbrellas */}
        {[
          { x: -W / 2 + 2.05, z: L / 2 + 2.85 },
          { x: W / 2 - 1.15, z: L / 2 + 2.85 },
        ].map((pt, idx) => (
          <group key={idx} position={[pt.x, 0, pt.z]}>
            <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.38, 0.38, 0.04, 14]} />
              <meshPhysicalMaterial map={woodPrimary.map} roughness={0.52} clearcoat={0.2} />
            </mesh>
            <mesh position={[0.15, 0.79, 0.1]}>
              <cylinderGeometry args={[0.042, 0.052, 0.13, 10]} />
              <meshPhysicalMaterial color="#FAF3EB" roughness={0.24} clearcoat={0.5} />
            </mesh>
            <mesh position={[0, 1.15, 0]}>
              <cylinderGeometry args={[0.022, 0.028, 2.3, 8]} />
              <meshStandardMaterial map={woodSecondary.map} roughness={0.65} />
            </mesh>
            <mesh position={[0, 2.25, 0]}>
              <coneGeometry args={[0.92, 0.36, 12, 1, true]} />
              <meshStandardMaterial color="#FAF0E4" roughness={0.85} side={THREE.DoubleSide} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Instanced exterior flower blooms (4 draw calls total!) */}
      <InstancedShelfBlooms bouquets={exteriorBouquets} />
    </group>
  );
}
