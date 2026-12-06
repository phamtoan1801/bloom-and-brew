import { useEffect, useMemo, useRef } from 'react';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { LIGHTING_PRESETS } from '../../../config/lightingPresets';
import { CHAIR_STYLES, THEME_PRESETS } from '../../../config/themes';
import { localShopRepository } from '../../../data/repository';
import type { LayoutFurniturePlacement } from '../../../data/types';
import { getFabricTextureSet, getWoodTextureSet } from '../../../engine/proceduralTextures';
import { useSceneStore } from '../../../stores/useSceneStore';
import { HotspotMarker } from '../../interaction/HotspotMarker';
import { FREE_GLB_MODELS, GlbFurnitureModel } from '../GlbFurnitureModel';
import { BUD_VASE_GEOM, CandleProp, LatteCupProp, MiniVaseShell } from './TableProps';

const CHAIR_LEG_GEOM = new THREE.CylinderGeometry(0.018, 0.012, 0.44, 8);
const CHAIR_UPRIGHT_GEOM = new THREE.CylinderGeometry(0.014, 0.016, 0.36, 8);
const ROUND_SEAT_GEOM = new THREE.CylinderGeometry(0.205, 0.195, 0.052, 18);
const SQUARE_SEAT_GEOM = new THREE.BoxGeometry(0.39, 0.055, 0.39);
const CHAIR_BACK_GEOM = new THREE.BoxGeometry(0.36, 0.22, 0.042);
const BOOK_GEOM = new THREE.BoxGeometry(0.22, 1, 0.048);

const CHAIR_LEG_OFFSETS: ReadonlyArray<[number, number, number, number, number]> = [
  [-0.145, 0.22, -0.145, 0.05, 0.05],
  [0.145, 0.22, -0.145, 0.05, -0.05],
  [-0.145, 0.22, 0.145, -0.05, 0.05],
  [0.145, 0.22, 0.145, -0.05, -0.05],
];

export interface ChairInstanceSpec {
  position: [number, number, number];
  rotationY: number;
}

export function InstancedCafeChairs({ chairs }: { chairs: ChairInstanceSpec[] }) {
  const chairStyle = useSceneStore((s) => s.chairStyle);
  const style = CHAIR_STYLES[chairStyle];

  const frameWood = useMemo(() => getWoodTextureSet(style.frameColor), [style.frameColor]);
  const seatFabric = useMemo(() => getFabricTextureSet(style.seatColor), [style.seatColor]);

  const legsRef = useRef<THREE.InstancedMesh>(null);
  const uprightsRef = useRef<THREE.InstancedMesh>(null);
  const seatsRef = useRef<THREE.InstancedMesh>(null);
  const backsRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    if (chairs.length === 0) return;
    const chairMat = new THREE.Matrix4();
    const partMat = new THREE.Matrix4();
    const outMat = new THREE.Matrix4();
    const euler = new THREE.Euler();
    const quat = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const one = new THREE.Vector3(1, 1, 1);

    let legIdx = 0;
    let upIdx = 0;

    chairs.forEach((c, idx) => {
      chairMat.makeRotationY(c.rotationY);
      chairMat.setPosition(c.position[0], c.position[1], c.position[2]);

      for (const [lx, ly, lz, rx, rz] of CHAIR_LEG_OFFSETS) {
        euler.set(rx, 0, rz);
        quat.setFromEuler(euler);
        pos.set(lx, ly, lz);
        partMat.compose(pos, quat, one);
        outMat.multiplyMatrices(chairMat, partMat);
        legsRef.current?.setMatrixAt(legIdx++, outMat);
      }

      for (const ux of [-0.15, 0.15]) {
        euler.set(-0.06, 0, 0);
        quat.setFromEuler(euler);
        pos.set(ux, 0.61, -0.16);
        partMat.compose(pos, quat, one);
        outMat.multiplyMatrices(chairMat, partMat);
        uprightsRef.current?.setMatrixAt(upIdx++, outMat);
      }

      quat.identity();
      pos.set(0, 0.45, 0);
      partMat.compose(pos, quat, one);
      outMat.multiplyMatrices(chairMat, partMat);
      seatsRef.current?.setMatrixAt(idx, outMat);

      euler.set(-0.08, 0, 0);
      quat.setFromEuler(euler);
      pos.set(0, 0.74, -0.168);
      partMat.compose(pos, quat, one);
      outMat.multiplyMatrices(chairMat, partMat);
      backsRef.current?.setMatrixAt(idx, outMat);
    });

    for (const m of [legsRef.current, uprightsRef.current, seatsRef.current, backsRef.current]) {
      if (!m) continue;
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    }
  }, [chairs, style.roundSeat]);

  if (chairs.length === 0) return null;

  return (
    <group key={`${chairStyle}-${chairs.length}`} name="InstancedCafeChairs">
      <instancedMesh ref={legsRef} args={[CHAIR_LEG_GEOM, undefined, chairs.length * 4]} frustumCulled={false}>
        <meshPhysicalMaterial map={frameWood.map} roughness={0.58} clearcoat={0.14} />
      </instancedMesh>
      <instancedMesh ref={uprightsRef} args={[CHAIR_UPRIGHT_GEOM, undefined, chairs.length * 2]} frustumCulled={false}>
        <meshStandardMaterial map={frameWood.map} roughness={0.6} />
      </instancedMesh>
      <instancedMesh
        ref={seatsRef}
        args={[style.roundSeat ? ROUND_SEAT_GEOM : SQUARE_SEAT_GEOM, undefined, chairs.length]}
        receiveShadow
        frustumCulled={false}
      >
        <meshStandardMaterial map={seatFabric.map} bumpMap={seatFabric.bumpMap} bumpScale={0.003} roughness={0.78} />
      </instancedMesh>
      <instancedMesh ref={backsRef} args={[CHAIR_BACK_GEOM, undefined, chairs.length]} frustumCulled={false}>
        <meshStandardMaterial map={seatFabric.map} bumpMap={seatFabric.bumpMap} bumpScale={0.003} roughness={0.78} />
      </instancedMesh>
    </group>
  );
}

export function CafeTableModel({
  placement,
  isSquare,
}: {
  placement: LayoutFurniturePlacement;
  isSquare: boolean;
}) {
  const theme = THEME_PRESETS[useSceneStore((s) => s.themeId)];
  const lighting = LIGHTING_PRESETS[useSceneStore((s) => s.timeOfDay)];
  const catalog = localShopRepository.getFurnitureById(placement.catalogId);
  const seats = catalog?.seats ?? (isSquare ? 4 : 2);

  const woodPrimary = useMemo(() => getWoodTextureSet(theme.woodPrimary), [theme.woodPrimary]);
  const woodSecondary = useMemo(
    () => getWoodTextureSet(theme.woodSecondary),
    [theme.woodSecondary],
  );

  return (
    <group position={placement.position} rotation={[0, placement.rotationY, 0]}>
      {isSquare ? (
        <RoundedBox
          args={[1.06, 0.052, 0.76]}
          radius={0.02}
          smoothness={3}
          position={[0, 0.74, 0]}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial
            map={woodPrimary.map}
            roughnessMap={woodPrimary.roughnessMap}
            bumpMap={woodPrimary.bumpMap}
            bumpScale={0.003}
            roughness={0.5}
            clearcoat={0.28}
            clearcoatRoughness={0.32}
          />
        </RoundedBox>
      ) : (
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.43, 0.42, 0.05, 22]} />
          <meshPhysicalMaterial
            map={woodPrimary.map}
            roughnessMap={woodPrimary.roughnessMap}
            bumpMap={woodPrimary.bumpMap}
            bumpScale={0.003}
            roughness={0.5}
            clearcoat={0.28}
            clearcoatRoughness={0.32}
          />
        </mesh>
      )}

      <mesh position={[0, 0.37, 0]}>
        <cylinderGeometry args={[0.042, 0.062, 0.72, 12]} />
        <meshStandardMaterial map={woodSecondary.map} roughness={0.62} />
      </mesh>
      <mesh position={[0, 0.022, 0]} receiveShadow>
        <cylinderGeometry args={[0.25, 0.28, 0.044, 18]} />
        <meshStandardMaterial color={theme.metalAccent} metalness={0.52} roughness={0.38} />
      </mesh>

      {/* Tabletop bud vase glass shell (blooms batched globally in ShopFurnitureLayer) */}
      <MiniVaseShell position={[-0.06, 0.766, -0.05]} />
      <CandleProp position={[0.1, 0.766, 0.06]} lit={lighting.candlesOn} />
      <LatteCupProp position={[-0.17, 0.766, 0.13]} rotationY={0.8} />

      {placement.hotspotType === 'table' && (
        <HotspotMarker
          position={[0, 1.22, 0]}
          label={`${placement.labelVi} — Đặt bàn & Góc chụp`}
          accentColor="#9BB09E"
          selection={{
            kind: 'table',
            instanceId: placement.instanceId,
            titleVi: placement.labelVi,
            seats,
            photoAngle: placement.photoAngle,
          }}
        />
      )}
    </group>
  );
}

export function BookshelfModel({ placement }: { placement: LayoutFurniturePlacement }) {
  const theme = THEME_PRESETS[useSceneStore((s) => s.themeId)];
  const woodSecondary = useMemo(
    () => getWoodTextureSet(theme.woodSecondary),
    [theme.woodSecondary],
  );
  const booksRef = useRef<THREE.InstancedMesh>(null);
  const shelfYs = [0.12, 0.54, 0.96, 1.38];

  useEffect(() => {
    if (!booksRef.current) return;
    const bookColors = ['#E6A29C', '#9BB09E', '#F0C77A', '#8EBDE0', '#D4A58E', '#B39DDB'];
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    let idx = 0;

    shelfYs.forEach((y, sIdx) => {
      for (let bIdx = 0; bIdx < 6; bIdx++) {
        const bh = 0.22 + ((sIdx + bIdx) % 3) * 0.035;
        dummy.position.set(0.02, y + 0.018 + bh / 2, -0.56 + bIdx * 0.14);
        dummy.rotation.set(bIdx === 5 ? 0.18 : 0, 0, 0);
        dummy.scale.set(1, bh, 1);
        dummy.updateMatrix();
        booksRef.current!.setMatrixAt(idx, dummy.matrix);
        color.set(bookColors[(sIdx * 3 + bIdx) % bookColors.length]);
        booksRef.current!.setColorAt(idx, color);
        idx++;
      }
    });
    booksRef.current.instanceMatrix.needsUpdate = true;
    if (booksRef.current.instanceColor) booksRef.current.instanceColor.needsUpdate = true;
  }, []);

  return (
    <group position={placement.position} rotation={[0, placement.rotationY, 0]}>
      <RoundedBox args={[0.04, 1.94, 1.56]} radius={0.01} position={[-0.18, 0.97, 0]} castShadow receiveShadow>
        <meshStandardMaterial map={woodSecondary.map} roughness={0.68} />
      </RoundedBox>
      {[-0.76, 0.76].map((zSide, idx) => (
        <RoundedBox key={idx} args={[0.38, 1.94, 0.045]} radius={0.01} position={[0, 0.97, zSide]} castShadow>
          <meshStandardMaterial map={woodSecondary.map} roughness={0.64} />
        </RoundedBox>
      ))}

      {[0.12, 0.54, 0.96, 1.38, 1.82].map((y, sIdx) => (
        <group key={sIdx} position={[0, y, 0]}>
          <RoundedBox args={[0.36, 0.032, 1.5]} radius={0.008} receiveShadow castShadow>
            <meshStandardMaterial map={woodSecondary.map} roughness={0.62} />
          </RoundedBox>
          {sIdx < 4 && (
            <mesh geometry={BUD_VASE_GEOM} position={[0.02, 0.018, 0.44]} scale={1.45}>
              <meshPhysicalMaterial
                color={sIdx % 2 === 0 ? '#FAF2E6' : '#DCE8DD'}
                roughness={0.28}
                clearcoat={0.5}
              />
            </mesh>
          )}
        </group>
      ))}

      {/* 24 instanced books (1 draw call!) */}
      <instancedMesh ref={booksRef} args={[BOOK_GEOM, undefined, 24]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.78} />
      </instancedMesh>
    </group>
  );
}

export function LoungeSeatingModel({
  placement,
  isSofa,
}: {
  placement: LayoutFurniturePlacement;
  isSofa: boolean;
}) {
  const theme = THEME_PRESETS[useSceneStore((s) => s.themeId)];
  const lighting = LIGHTING_PRESETS[useSceneStore((s) => s.timeOfDay)];
  const catalog = localShopRepository.getFurnitureById(placement.catalogId);
  const w = isSofa ? 1.56 : 0.8;

  const lampShadeFabric = useMemo(() => getFabricTextureSet('#FFF5E4'), []);
  const woodPrimary = useMemo(() => getWoodTextureSet(theme.woodPrimary), [theme.woodPrimary]);
  const woodSecondary = useMemo(
    () => getWoodTextureSet(theme.woodSecondary),
    [theme.woodSecondary],
  );

  return (
    <group position={placement.position} rotation={[0, placement.rotationY, 0]}>
      {isSofa ? (
        <GlbFurnitureModel url={FREE_GLB_MODELS.velvetSofa} position={[0, 0, -0.05]} targetHeight={0.86} />
      ) : (
        <GlbFurnitureModel url={FREE_GLB_MODELS.sheenChair} position={[0, 0, 0]} targetHeight={0.84} />
      )}

      <group position={[0, 0, 0.88]}>
        <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.36, 0.34, 0.042, 20]} />
          <meshPhysicalMaterial map={woodPrimary.map} roughness={0.52} clearcoat={0.22} />
        </mesh>
        <mesh position={[0, 0.19, 0]} castShadow>
          <cylinderGeometry args={[0.038, 0.052, 0.38, 12]} />
          <meshStandardMaterial map={woodSecondary.map} roughness={0.65} />
        </mesh>
        <group position={[0.14, 0.408, 0.08]} rotation={[0, -0.4, 0]}>
          <RoundedBox args={[0.18, 0.016, 0.13]} radius={0.004}>
            <meshStandardMaterial color="#FFFDF7" roughness={0.88} />
          </RoundedBox>
        </group>
        <CandleProp position={[0.08, 0.402, -0.11]} lit={lighting.candlesOn} />
        <GlbFurnitureModel
          url={FREE_GLB_MODELS.glassVaseFlowers}
          position={[-0.04, 0.402, -0.02]}
          targetHeight={0.32}
          castShadow={false}
          hideOnLow
        />
        <LatteCupProp position={[-0.14, 0.402, 0.13]} rotationY={1.1} />
      </group>

      <group position={[w / 2 + 0.25, 0, -0.18]}>
        <mesh position={[0, 0.78, 0]}>
          <cylinderGeometry args={[0.018, 0.024, 1.56, 10]} />
          <meshStandardMaterial color={theme.metalAccent} metalness={0.65} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.02, 0]} receiveShadow>
          <cylinderGeometry args={[0.16, 0.18, 0.04, 16]} />
          <meshStandardMaterial color={theme.metalAccent} metalness={0.65} roughness={0.32} />
        </mesh>
        <mesh position={[0, 1.58, 0]}>
          <cylinderGeometry args={[0.14, 0.22, 0.28, 16, 1, true]} />
          <meshStandardMaterial
            map={lampShadeFabric.map}
            bumpMap={lampShadeFabric.bumpMap}
            bumpScale={0.003}
            emissive={lighting.lampsOn ? '#FFBC66' : '#000000'}
            emissiveIntensity={lighting.lampsOn ? 1.45 : 0}
            roughness={0.78}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {placement.hotspotType === 'table' && (
        <HotspotMarker
          position={[0, 1.15, 0.2]}
          label={`${placement.labelVi} — Đặt chỗ & Góc chụp`}
          accentColor="#9BB09E"
          selection={{
            kind: 'table',
            instanceId: placement.instanceId,
            titleVi: placement.labelVi,
            seats: catalog?.seats ?? (isSofa ? 3 : 1),
            photoAngle: placement.photoAngle,
          }}
        />
      )}
    </group>
  );
}
