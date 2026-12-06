import { useEffect, useMemo, useRef } from 'react';
import { RoundedBox, Text } from '@react-three/drei';
import * as THREE from 'three';
import { LIGHTING_PRESETS } from '../../../config/lightingPresets';
import { THEME_PRESETS } from '../../../config/themes';
import { localShopRepository } from '../../../data/repository';
import type { FlowerSpecies, LayoutFurniturePlacement } from '../../../data/types';
import { getWoodTextureSet } from '../../../engine/proceduralTextures';
import { useSceneStore } from '../../../stores/useSceneStore';
import { HotspotMarker } from '../../interaction/HotspotMarker';
import { InstancedShelfBlooms, type InstancedBouquetSpec } from '../FlowerMesh';
import { PITCHER_VASE_GEOM, SHELF_VASE_GEOM } from './TableProps';

const BUCKET_GEOM = new THREE.CylinderGeometry(0.102, 0.074, 0.22, 12);
const KRAFT_CONE_GEOM = new THREE.CylinderGeometry(0.098, 0.022, 0.25, 10, 1, true);
const RIBBON_COLLAR_GEOM = new THREE.TorusGeometry(0.044, 0.011, 6, 12);
const GLASS_SHELF_MAT = new THREE.MeshPhysicalMaterial({
  color: '#E7F6FA',
  roughness: 0.06,
  metalness: 0.08,
  clearcoat: 1,
  clearcoatRoughness: 0.05,
  transparent: true,
  opacity: 0.42,
  depthWrite: false,
});

const WATER_COL_GEOM = new THREE.CylinderGeometry(0.082, 0.072, 0.15, 14);
const WATER_COL_MAT = new THREE.MeshPhysicalMaterial({
  color: '#D4EEF7',
  roughness: 0.05,
  clearcoat: 0.9,
  transparent: true,
  opacity: 0.36,
  depthWrite: false,
});

export function FlowerShelfModel({ placement }: { placement: LayoutFurniturePlacement }) {
  const theme = THEME_PRESETS[useSceneStore((s) => s.themeId)];
  const lighting = LIGHTING_PRESETS[useSceneStore((s) => s.timeOfDay)];
  const flowers = useMemo(() => localShopRepository.getFlowers(), []);

  const woodPrimary = useMemo(() => getWoodTextureSet(theme.woodPrimary), [theme.woodPrimary]);
  const woodSecondary = useMemo(
    () => getWoodTextureSet(theme.woodSecondary),
    [theme.woodSecondary],
  );

  const bucketsRef = useRef<THREE.InstancedMesh>(null);
  const vasesRef = useRef<THREE.InstancedMesh>(null);
  const waterRef = useRef<THREE.InstancedMesh>(null);
  const kraftConesRef = useRef<THREE.InstancedMesh>(null);
  const ribbonsRef = useRef<THREE.InstancedMesh>(null);

  // 6 signature interactive flowers + 24 lush supporting floral arrangements across 4 tiers = 30 overflowing arrangements!
  const { primarySlots, bucketSlots, kraftSlots, allBouquets } = useMemo(() => {
    const primary = flowers.map((f, idx) => {
      const isTop = idx < 3;
      const zOffset = isTop ? (1 - idx) * 0.95 : (1 - (idx - 3)) * 0.95;
      const xOffset = isTop ? -0.18 : 0.05;
      const yOffset = isTop ? 1.18 : 0.68;
      return {
        flower: f,
        localPos: [xOffset, yOffset, zOffset] as [number, number, number],
      };
    });

    const vaseExtras: Array<{
      pos: [number, number, number];
      species: FlowerSpecies;
      colorHex: string;
      secondaryHex: string;
      scale: number;
    }> = [
      // Tier 1 (Top shelf) dense fillers
      { pos: [-0.18, 1.18, 0.48], species: 'rose', colorHex: '#C42B3E', secondaryHex: '#F5B7C0', scale: 0.96 },
      { pos: [-0.18, 1.18, -0.48], species: 'daisy', colorHex: '#FFFDF7', secondaryHex: '#F5C443', scale: 0.94 },
      { pos: [-0.18, 1.18, -1.32], species: 'sunflower', colorHex: '#F2BD39', secondaryHex: '#5C3A21', scale: 1.0 },
      { pos: [-0.18, 1.18, 1.32], species: 'rose', colorHex: '#FFF9EE', secondaryHex: '#F3DFB8', scale: 0.98 },
      // Tier 2 (Upper-mid shelf) dense fillers
      { pos: [0.05, 0.68, 0.46], species: 'rose', colorHex: '#F2A7B5', secondaryHex: '#FCE4EA', scale: 0.96 },
      { pos: [0.05, 0.68, -0.46], species: 'sunflower', colorHex: '#F2BD39', secondaryHex: '#5C3A21', scale: 0.95 },
      { pos: [0.05, 0.68, -1.3], species: 'hydrangea', colorHex: '#8EBDE0', secondaryHex: '#D7ECF9', scale: 0.94 },
      { pos: [0.05, 0.68, 1.3], species: 'tulip', colorHex: '#E65C4F', secondaryHex: '#FAD1BE', scale: 0.94 },
      { pos: [0.05, 0.68, -0.02], species: 'rose', colorHex: '#FFF9EE', secondaryHex: '#F3DFB8', scale: 0.92 },
      { pos: [0.05, 0.68, 0.94], species: 'rose', colorHex: '#C42B3E', secondaryHex: '#F5B7C0', scale: 0.94 },
    ];

    // Tier 3 (Lower-mid) + Tier 4 (Floor step) wrapped kraft bouquets (8 bouquets!)
    const kraftSpecs: Array<{
      pos: [number, number, number];
      species: FlowerSpecies;
      colorHex: string;
      secondaryHex: string;
      scale: number;
    }> = [
      { pos: [0.27, 0.34, -1.24], species: 'tulip', colorHex: '#E65C4F', secondaryHex: '#FAD1BE', scale: 0.95 },
      { pos: [0.27, 0.34, -0.42], species: 'rose', colorHex: '#E88B9C', secondaryHex: '#F9D6DC', scale: 0.96 },
      { pos: [0.27, 0.34, 0.42], species: 'daisy', colorHex: '#FFFDF7', secondaryHex: '#F5C443', scale: 0.92 },
      { pos: [0.27, 0.34, 1.24], species: 'rose', colorHex: '#C42B3E', secondaryHex: '#F5B7C0', scale: 0.96 },
      { pos: [0.46, 0.16, -0.92], species: 'rose', colorHex: '#FFF9EE', secondaryHex: '#F3DFB8', scale: 0.92 },
      { pos: [0.46, 0.16, -0.14], species: 'tulip', colorHex: '#F49A7A', secondaryHex: '#FDE2D2', scale: 0.94 },
      { pos: [0.46, 0.16, 0.56], species: 'lavender', colorHex: '#9B82C9', secondaryHex: '#D4C6EE', scale: 0.95 },
      { pos: [0.46, 0.16, 1.18], species: 'sunflower', colorHex: '#F2BD39', secondaryHex: '#5C3A21', scale: 0.92 },
    ];

    // 6 Lower terracotta floor-step florist pots
    const potSpecs: Array<{
      pos: [number, number, number];
      species: FlowerSpecies;
      colorHex: string;
      secondaryHex: string;
      scale: number;
    }> = [
      { pos: [0.27, 0.32, -0.84], species: 'sunflower', colorHex: '#F2BD39', secondaryHex: '#5C3A21', scale: 1.04 },
      { pos: [0.27, 0.32, 0.0], species: 'rose', colorHex: '#C42B3E', secondaryHex: '#F5B7C0', scale: 1.02 },
      { pos: [0.27, 0.32, 0.84], species: 'hydrangea', colorHex: '#8EBDE0', secondaryHex: '#D7ECF9', scale: 1.0 },
      { pos: [0.46, 0.16, -1.36], species: 'hydrangea', colorHex: '#F3B6C6', secondaryHex: '#FCE8EE', scale: 0.96 },
      { pos: [0.46, 0.16, 0.21], species: 'daisy', colorHex: '#FFFDF7', secondaryHex: '#F5C443', scale: 0.96 },
      { pos: [0.46, 0.16, 1.46], species: 'rose', colorHex: '#E88B9C', secondaryHex: '#F9D6DC', scale: 0.98 },
    ];

    const bouquets: InstancedBouquetSpec[] = [
      ...primary.map((s) => ({
        position: s.localPos,
        colorHex: s.flower.colorHex,
        secondaryHex: s.flower.secondaryHex,
        species: s.flower.species,
        scale: 1.05,
      })),
      ...vaseExtras.map((e) => ({
        position: e.pos,
        colorHex: e.colorHex,
        secondaryHex: e.secondaryHex,
        species: e.species,
        scale: e.scale,
      })),
      ...kraftSpecs.map((k) => ({
        position: k.pos,
        colorHex: k.colorHex,
        secondaryHex: k.secondaryHex,
        species: k.species,
        scale: k.scale,
      })),
      ...potSpecs.map((p) => ({
        position: p.pos,
        colorHex: p.colorHex,
        secondaryHex: p.secondaryHex,
        species: p.species,
        scale: p.scale,
      })),
    ];

    return {
      primarySlots: primary,
      bucketSlots: potSpecs,
      kraftSlots: kraftSpecs,
      allBouquets: bouquets,
    };
  }, [flowers]);

  const vasePositions = useMemo(
    () =>
      allBouquets
        .slice(0, allBouquets.length - bucketSlots.length - kraftSlots.length)
        .map((b) => b.position),
    [allBouquets, bucketSlots.length, kraftSlots.length],
  );

  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (vasesRef.current && waterRef.current) {
      vasePositions.forEach((pos, idx) => {
        dummy.position.set(pos[0], pos[1], pos[2]);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        vasesRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(pos[0], pos[1] + 0.085, pos[2]);
        dummy.updateMatrix();
        waterRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      vasesRef.current.instanceMatrix.needsUpdate = true;
      waterRef.current.instanceMatrix.needsUpdate = true;
    }

    if (bucketsRef.current) {
      bucketSlots.forEach((b, idx) => {
        dummy.position.set(b.pos[0], b.pos[1] + 0.1, b.pos[2]);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1.04);
        dummy.updateMatrix();
        bucketsRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      bucketsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (kraftConesRef.current && ribbonsRef.current) {
      kraftSlots.forEach((k, idx) => {
        dummy.position.set(k.pos[0], k.pos[1] + 0.14, k.pos[2]);
        dummy.rotation.set(0, 0, -0.06);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        kraftConesRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(k.pos[0], k.pos[1] + 0.08, k.pos[2]);
        dummy.rotation.set(Math.PI / 2, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        ribbonsRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      kraftConesRef.current.instanceMatrix.needsUpdate = true;
      ribbonsRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [vasePositions, bucketSlots, kraftSlots]);

  return (
    <group position={placement.position} rotation={[0, placement.rotationY, 0]}>
      {/* 4-tier solid honey-oak stepped florist stand */}
      <RoundedBox
        args={[0.42, 0.16, 3.24]}
        radius={0.015}
        smoothness={2}
        position={[0.44, 0.08, 0]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          map={woodSecondary.map}
          roughnessMap={woodSecondary.roughnessMap}
          bumpMap={woodSecondary.bumpMap}
          bumpScale={0.003}
          roughness={0.64}
          clearcoat={0.12}
        />
      </RoundedBox>
      <RoundedBox
        args={[0.48, 0.32, 3.24]}
        radius={0.018}
        smoothness={2}
        position={[0.24, 0.16, 0]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          map={woodPrimary.map}
          roughnessMap={woodPrimary.roughnessMap}
          bumpMap={woodPrimary.bumpMap}
          bumpScale={0.003}
          roughness={0.62}
          clearcoat={0.14}
        />
      </RoundedBox>
      <RoundedBox
        args={[0.5, 0.68, 3.24]}
        radius={0.018}
        smoothness={2}
        position={[0.05, 0.34, 0]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          map={woodSecondary.map}
          roughnessMap={woodSecondary.roughnessMap}
          bumpMap={woodSecondary.bumpMap}
          bumpScale={0.003}
          roughness={0.64}
          clearcoat={0.12}
        />
      </RoundedBox>
      <RoundedBox
        args={[0.46, 1.18, 3.24]}
        radius={0.018}
        smoothness={2}
        position={[-0.18, 0.59, 0]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          map={woodPrimary.map}
          roughnessMap={woodPrimary.roughnessMap}
          bumpMap={woodPrimary.bumpMap}
          bumpScale={0.003}
          roughness={0.62}
          clearcoat={0.14}
        />
      </RoundedBox>

      {/* Back timber trellis panel + pergola overhang + 3 warm copper Edison spot pendants */}
      <RoundedBox args={[0.055, 2.25, 3.3]} radius={0.015} position={[-0.4, 1.125, 0]} castShadow>
        <meshStandardMaterial map={woodSecondary.map} roughness={0.68} />
      </RoundedBox>
      <RoundedBox args={[0.64, 0.06, 3.3]} radius={0.012} position={[-0.1, 2.22, 0]} castShadow>
        <meshStandardMaterial map={woodSecondary.map} roughness={0.64} />
      </RoundedBox>
      {[-1.05, 0, 1.05].map((zLamp, i) => (
        <group key={`spot-${i}`} position={[0.06, 2.1, zLamp]}>
          <mesh position={[0, 0.07, 0]}>
            <cylinderGeometry args={[0.006, 0.006, 0.14, 6]} />
            <meshStandardMaterial color="#3B2A20" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <coneGeometry args={[0.095, 0.075, 14, 1, true]} />
            <meshStandardMaterial color="#C88D54" metalness={0.72} roughness={0.28} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, -0.025, 0]}>
            <sphereGeometry args={[0.032, 10, 8]} />
            <meshStandardMaterial
              color="#FFF4D4"
              emissive="#FFB95C"
              emissiveIntensity={lighting.lampsOn ? 2.6 : 0.15}
              roughness={0.18}
            />
          </mesh>
        </group>
      ))}
      {/* Oak bouquet cradle rails securing kraft-wrapped stems on lower tiers */}
      <RoundedBox args={[0.04, 0.06, 3.2]} radius={0.01} position={[0.33, 0.38, 0]}>
        <meshStandardMaterial map={woodSecondary.map} roughness={0.62} />
      </RoundedBox>
      <RoundedBox args={[0.04, 0.06, 3.2]} radius={0.01} position={[0.52, 0.2, 0]}>
        <meshStandardMaterial map={woodSecondary.map} roughness={0.62} />
      </RoundedBox>

      {/* Header chalkboard sign (compact, centered text) */}
      <RoundedBox args={[0.05, 0.24, 2.3]} radius={0.02} position={[-0.35, 1.88, 0]}>
        <meshStandardMaterial color="#FAF3EB" roughness={0.82} />
      </RoundedBox>
      <Text
        position={[-0.315, 1.88, 0]}
        rotation={[0, Math.PI / 2, 0]}
        fontSize={0.088}
        color="#4A3228"
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.04}
      >
        HOA TƯƠI ĐÀ LẠT MỖI NGÀY
      </Text>

      {/* Instanced crystal vases + water columns + warm terracotta pots + kraft wrapped bouquets */}
      <instancedMesh
        ref={vasesRef}
        args={[SHELF_VASE_GEOM, GLASS_SHELF_MAT, vasePositions.length]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={waterRef}
        args={[WATER_COL_GEOM, WATER_COL_MAT, vasePositions.length]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={bucketsRef}
        args={[BUCKET_GEOM, undefined, bucketSlots.length]}
        frustumCulled={false}
      >
        <meshStandardMaterial color="#C98463" roughness={0.62} />
      </instancedMesh>
      <instancedMesh
        ref={kraftConesRef}
        args={[KRAFT_CONE_GEOM, undefined, kraftSlots.length]}
        frustumCulled={false}
      >
        <meshStandardMaterial color="#D8B388" roughness={0.84} side={THREE.DoubleSide} />
      </instancedMesh>
      <instancedMesh
        ref={ribbonsRef}
        args={[RIBBON_COLLAR_GEOM, undefined, kraftSlots.length]}
        frustumCulled={false}
      >
        <meshPhysicalMaterial color="#C95F73" roughness={0.44} sheen={0.7} sheenColor="#FFD6DF" />
      </instancedMesh>

      {/* Brass watering can placed neatly on clear front step corner */}
      <group position={[0.48, 0.16, -1.52]}>
        <mesh position={[0, 0.09, 0]} castShadow>
          <cylinderGeometry args={[0.065, 0.08, 0.18, 12]} />
          <meshStandardMaterial color="#C89F5D" metalness={0.76} roughness={0.28} />
        </mesh>
        <mesh position={[0.08, 0.12, 0]} rotation={[0, 0, -0.7]}>
          <cylinderGeometry args={[0.01, 0.016, 0.16, 8]} />
          <meshStandardMaterial color="#C89F5D" metalness={0.76} roughness={0.28} />
        </mesh>
      </group>

      {/* Interactive hotspots for the 6 signature catalog flowers */}
      {primarySlots.map(({ flower, localPos }) => (
        <HotspotMarker
          key={flower.id}
          position={[localPos[0], localPos[1] + 0.48, localPos[2]]}
          label={flower.nameVi}
          accentColor={flower.colorHex}
          selection={{ kind: 'flower', flowerId: flower.id, titleVi: flower.nameVi }}
        />
      ))}

      {/* Multi-species instanced botanical displays across all 18 vessels */}
      <InstancedShelfBlooms bouquets={allBouquets} />
    </group>
  );
}

export function FlowerFridgeModel({ placement }: { placement: LayoutFurniturePlacement }) {
  const theme = THEME_PRESETS[useSceneStore((s) => s.themeId)];
  const woodSecondary = useMemo(
    () => getWoodTextureSet(theme.woodSecondary),
    [theme.woodSecondary],
  );
  const bucketsRef = useRef<THREE.InstancedMesh>(null);

  const fridgeBouquets = useMemo<InstancedBouquetSpec[]>(() => {
    const specs: Array<{ color: string; sec: string; species: FlowerSpecies }> = [
      { color: '#E88B9C', sec: '#F9D6DC', species: 'rose' },
      { color: '#F2BD39', sec: '#5C3A21', species: 'sunflower' },
      { color: '#8EBDE0', sec: '#D7ECF9', species: 'hydrangea' },
      { color: '#9B82C9', sec: '#D4C6EE', species: 'lavender' },
      { color: '#F49A7A', sec: '#FDE2D2', species: 'tulip' },
      { color: '#FFFDF7', sec: '#F5C443', species: 'daisy' },
    ];
    const list: InstancedBouquetSpec[] = [];
    [0.62, 1.16, 1.68].forEach((y, idx) => {
      [-0.56, 0, 0.56].forEach((zOff, bIdx) => {
        const sp = specs[(idx * 3 + bIdx) % specs.length];
        list.push({
          position: [0.2, y - 0.01, zOff],
          colorHex: sp.color,
          secondaryHex: sp.sec,
          species: sp.species,
          scale: 0.94,
        });
      });
    });
    return list;
  }, []);

  useEffect(() => {
    if (!bucketsRef.current) return;
    const dummy = new THREE.Object3D();
    let idx = 0;
    [0.62, 1.16, 1.68].forEach((y) => {
      [-0.56, 0, 0.56].forEach((zOff) => {
        dummy.position.set(0.2, y + 0.12, zOff);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        bucketsRef.current!.setMatrixAt(idx++, dummy.matrix);
      });
    });
    bucketsRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <group position={placement.position} rotation={[0, placement.rotationY, 0]}>
      {/* Open-front cabinet shell so glass doors reveal interior flowers clearly */}
      <RoundedBox
        args={[0.14, 2.24, 2.02]}
        radius={0.02}
        smoothness={2}
        position={[-0.38, 1.12, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#F6EFE6" roughness={0.44} />
      </RoundedBox>
      <RoundedBox
        args={[0.9, 0.36, 2.02]}
        radius={0.02}
        smoothness={2}
        position={[0, 0.18, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#F6EFE6" roughness={0.44} />
      </RoundedBox>
      <RoundedBox
        args={[0.9, 0.24, 2.02]}
        radius={0.02}
        smoothness={2}
        position={[0, 2.12, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#F6EFE6" roughness={0.44} />
      </RoundedBox>
      {[-0.95, 0.95].map((zS, i) => (
        <mesh key={`fside-${i}`} position={[0, 1.18, zS]} receiveShadow>
          <boxGeometry args={[0.88, 1.72, 0.08]} />
          <meshStandardMaterial color="#F6EFE6" roughness={0.44} />
        </mesh>
      ))}

      {/* Honey-oak architectural frame trims matching the flower stand */}
      {[-0.98, 0.98].map((zTrim, i) => (
        <RoundedBox
          key={`ftrim-${i}`}
          args={[0.93, 2.26, 0.08]}
          radius={0.015}
          position={[0, 1.13, zTrim]}
          castShadow
        >
          <meshStandardMaterial map={woodSecondary.map} roughness={0.62} />
        </RoundedBox>
      ))}
      <RoundedBox args={[0.94, 0.09, 2.08]} radius={0.015} position={[0, 2.24, 0]} castShadow>
        <meshStandardMaterial map={woodSecondary.map} roughness={0.6} />
      </RoundedBox>

      <RoundedBox args={[0.04, 0.18, 1.84]} radius={0.01} smoothness={2} position={[0.45, 2.08, 0]}>
        <meshStandardMaterial map={woodSecondary.map} roughness={0.55} />
      </RoundedBox>
      <Text
        position={[0.475, 2.08, 0.64]}
        rotation={[0, Math.PI / 2, 0]}
        fontSize={0.068}
        color="#F7D9A8"
        anchorX="center"
        anchorY="middle"
      >
        4.5°C · FRESH
      </Text>

      {/* Backlit rear wall panel inside fridge (keeps glass front completely transparent!) */}
      <mesh position={[-0.28, 1.18, 0]}>
        <boxGeometry args={[0.04, 1.66, 1.82]} />
        <meshStandardMaterial
          color="#FFF5E6"
          emissive="#FFE1B8"
          emissiveIntensity={0.48}
          roughness={0.32}
        />
      </mesh>

      {[0.62, 1.16, 1.68].map((y, idx) => (
        <mesh key={idx} position={[0.16, y, 0]} material={GLASS_SHELF_MAT}>
          <boxGeometry args={[0.58, 0.02, 1.76]} />
        </mesh>
      ))}
      <instancedMesh ref={bucketsRef} args={[BUCKET_GEOM, undefined, 9]} frustumCulled={false}>
        <meshStandardMaterial color="#C98463" roughness={0.62} />
      </instancedMesh>

      <InstancedShelfBlooms bouquets={fridgeBouquets} />

      <mesh position={[0.46, 1.18, 0]}>
        <boxGeometry args={[0.024, 1.68, 1.86]} />
        <meshPhysicalMaterial
          color="#E6F5FC"
          roughness={0.08}
          metalness={0.05}
          clearcoat={0.45}
          clearcoatRoughness={0.08}
          transparent
          opacity={0.14}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0.475, 1.18, 0]}>
        <boxGeometry args={[0.03, 1.7, 0.045]} />
        <meshStandardMaterial color={theme.metalAccent} roughness={0.35} metalness={0.65} />
      </mesh>
      {[-0.08, 0.08].map((zH, i) => (
        <mesh key={i} position={[0.5, 1.18, zH]}>
          <cylinderGeometry args={[0.009, 0.009, 0.44, 8]} />
          <meshStandardMaterial color={theme.metalAccent} roughness={0.3} metalness={0.75} />
        </mesh>
      ))}

      <HotspotMarker
        position={[0.62, 1.55, 0]}
        label="Tủ Lạnh Bảo Quản Hoa (4–6°C)"
        accentColor="#7AC5E3"
        selection={{ kind: 'fridge', titleVi: placement.labelVi }}
      />
    </group>
  );
}

export function WorkbenchModel({ placement }: { placement: LayoutFurniturePlacement }) {
  const theme = THEME_PRESETS[useSceneStore((s) => s.themeId)];
  const woodPrimary = useMemo(() => getWoodTextureSet(theme.woodPrimary), [theme.woodPrimary]);
  const woodSecondary = useMemo(
    () => getWoodTextureSet(theme.woodSecondary),
    [theme.woodSecondary],
  );

  return (
    <group position={placement.position} rotation={[0, placement.rotationY, 0]}>
      <RoundedBox
        args={[1.38, 0.072, 0.86]}
        radius={0.018}
        smoothness={3}
        position={[0, 0.88, 0]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          map={woodPrimary.map}
          roughnessMap={woodPrimary.roughnessMap}
          bumpMap={woodPrimary.bumpMap}
          bumpScale={0.0035}
          roughness={0.58}
          clearcoat={0.16}
        />
      </RoundedBox>

      <RoundedBox args={[1.24, 0.04, 0.72]} radius={0.01} position={[0, 0.26, 0]} receiveShadow>
        <meshStandardMaterial map={woodSecondary.map} roughness={0.72} />
      </RoundedBox>

      <mesh position={[-0.36, 0.36, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.09, 0.16, 14]} />
        <meshStandardMaterial color="#D4886A" roughness={0.7} />
      </mesh>
      <RoundedBox args={[0.32, 0.16, 0.28]} radius={0.025} position={[0.3, 0.36, 0]}>
        <meshStandardMaterial color="#C8A984" roughness={0.88} />
      </RoundedBox>

      {[
        [-0.59, 0.44, -0.35],
        [0.59, 0.44, -0.35],
        [-0.59, 0.44, 0.35],
        [0.59, 0.44, 0.35],
      ].map((p, idx) => (
        <RoundedBox
          key={idx}
          args={[0.068, 0.88, 0.068]}
          radius={0.01}
          position={p as [number, number, number]}
          castShadow
        >
          <meshStandardMaterial map={woodSecondary.map} roughness={0.68} />
        </RoundedBox>
      ))}

      {/* Kraft & Pastel Silk Wrapping Paper Rolls */}
      <mesh position={[-0.44, 0.96, -0.2]} rotation={[0, 0.18, Math.PI / 2]}>
        <cylinderGeometry args={[0.044, 0.044, 0.4, 14]} />
        <meshStandardMaterial color="#D6AD84" roughness={0.82} />
      </mesh>
      <mesh position={[-0.38, 0.955, 0.02]} rotation={[0, -0.12, Math.PI / 2]}>
        <cylinderGeometry args={[0.038, 0.038, 0.38, 14]} />
        <meshPhysicalMaterial color="#F4C7D0" roughness={0.62} sheen={0.5} sheenColor="#FFFFFF" />
      </mesh>

      {/* Satin Ribbon Spools */}
      <mesh position={[-0.14, 0.955, -0.24]}>
        <cylinderGeometry args={[0.042, 0.042, 0.075, 14]} />
        <meshPhysicalMaterial color="#C95F73" roughness={0.42} sheen={0.8} sheenColor="#FFD6DF" />
      </mesh>
      <mesh position={[-0.03, 0.948, -0.27]}>
        <cylinderGeometry args={[0.036, 0.036, 0.06, 14]} />
        <meshPhysicalMaterial color="#F7EFE3" roughness={0.45} sheen={0.8} sheenColor="#FFFFFF" />
      </mesh>

      {/* Brass Florist Misting Bottle */}
      <group position={[0.48, 0.916, -0.2]}>
        <mesh position={[0, 0.055, 0]}>
          <cylinderGeometry args={[0.034, 0.042, 0.11, 14]} />
          <meshStandardMaterial color="#C9A25F" metalness={0.78} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.125, 0]}>
          <cylinderGeometry args={[0.012, 0.02, 0.035, 10]} />
          <meshStandardMaterial color="#C9A25F" metalness={0.8} roughness={0.25} />
        </mesh>
      </group>

      {/* Florist Shears */}
      <group position={[-0.08, 0.922, 0.18]} rotation={[0, 0.55, 0]}>
        <mesh position={[-0.012, 0, -0.03]} rotation={[0, 0.12, 0]}>
          <boxGeometry args={[0.008, 0.004, 0.09]} />
          <meshStandardMaterial color="#BDC5CA" metalness={0.8} roughness={0.22} />
        </mesh>
        <mesh position={[0.012, 0, -0.03]} rotation={[0, -0.12, 0]}>
          <boxGeometry args={[0.008, 0.004, 0.09]} />
          <meshStandardMaterial color="#BDC5CA" metalness={0.8} roughness={0.22} />
        </mesh>
        <mesh position={[-0.022, 0, 0.035]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.018, 0.0045, 6, 12]} />
          <meshStandardMaterial color="#C95F73" roughness={0.5} />
        </mesh>
        <mesh position={[0.022, 0, 0.035]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.018, 0.0045, 6, 12]} />
          <meshStandardMaterial color="#C95F73" roughness={0.5} />
        </mesh>
      </group>

      {/* Glazed ceramic pitcher with multi-flower arrangement in progress */}
      <group position={[0.24, 0.916, 0.04]}>
        <mesh geometry={PITCHER_VASE_GEOM} castShadow>
          <meshPhysicalMaterial
            color="#F9F2E8"
            roughness={0.26}
            clearcoat={0.55}
            clearcoatRoughness={0.25}
          />
        </mesh>
        <group position={[0, -0.02, 0]} scale={0.85}>
          <InstancedShelfBlooms
            bouquets={[
              { position: [0, 0, 0], colorHex: '#E88B9C', secondaryHex: '#FDE2D2', species: 'rose' },
            ]}
          />
        </group>
      </group>

      <HotspotMarker
        position={[0.18, 1.42, 0]}
        label="Bàn Cắm Hoa — Thử Tự Cắm Bó Hoa!"
        accentColor="#F49A7A"
        selection={{ kind: 'workbench', titleVi: placement.labelVi }}
      />
    </group>
  );
}
