import { useEffect, useMemo, useRef } from 'react';
import { RoundedBox, Text } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { LIGHTING_PRESETS } from '../../../config/lightingPresets';
import { THEME_PRESETS } from '../../../config/themes';
import type { LayoutFurniturePlacement } from '../../../data/types';
import { getTerrazzoTexture, getWoodTextureSet } from '../../../engine/proceduralTextures';
import { audioManager } from '../../../services/audioManager';
import { useInteractionStore } from '../../../stores/useInteractionStore';
import { useSceneStore } from '../../../stores/useSceneStore';
import { HotspotMarker } from '../../interaction/HotspotMarker';
import { BerryCakeProp, CroissantProp, LatteCupProp, PORCELAIN_CUP_GEOM } from './TableProps';

function ChibiBarista({
  onOrderClick,
}: {
  onOrderClick: () => void;
}) {
  const bodyRef = useRef<THREE.Group>(null);
  const waveArmRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (bodyRef.current) {
      bodyRef.current.position.y = Math.sin(t * 2.1) * 0.012;
      bodyRef.current.rotation.y = Math.sin(t * 0.7) * 0.06;
    }
    if (waveArmRef.current) {
      waveArmRef.current.rotation.z = -0.35 + Math.sin(t * 3.2) * 0.18;
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    audioManager.playClickPop();
    onOrderClick();
  };

  return (
    <group
      name="chibi-barista"
      position={[0.78, 0, 0.08]}
      rotation={[0, -Math.PI / 2, 0]}
      onClick={handleClick}
    >
      <group ref={bodyRef}>
        {/* Shoes & Legs */}
        {[-0.085, 0.085].map((xOff, i) => (
          <group key={i} position={[xOff, 0, 0]}>
            <mesh position={[0, 0.045, 0.02]} castShadow>
              <boxGeometry args={[0.09, 0.08, 0.14]} />
              <meshStandardMaterial color="#3D281F" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.24, 0]} castShadow>
              <cylinderGeometry args={[0.045, 0.042, 0.34, 10]} />
              <meshStandardMaterial color="#5D4B42" roughness={0.78} />
            </mesh>
          </group>
        ))}

        {/* Cream Sweater Torso */}
        <RoundedBox args={[0.34, 0.42, 0.22]} radius={0.07} smoothness={3} position={[0, 0.62, 0]} castShadow>
          <meshStandardMaterial color="#FDF6EE" roughness={0.75} />
        </RoundedBox>

        {/* Sage-Green Bloom & Brew Apron */}
        <RoundedBox args={[0.35, 0.48, 0.23]} radius={0.04} smoothness={2} position={[0, 0.56, 0.015]} castShadow>
          <meshStandardMaterial color="#5A7D5C" roughness={0.82} />
        </RoundedBox>
        {/* Apron Pocket */}
        <RoundedBox args={[0.18, 0.11, 0.03]} radius={0.015} position={[0, 0.48, 0.13]} castShadow>
          <meshStandardMaterial color="#4A6B4C" roughness={0.84} />
        </RoundedBox>
        <Text
          position={[0, 0.66, 0.135]}
          fontSize={0.036}
          color="#FFFDF8"
          anchorX="center"
          anchorY="middle"
        >
          Bloom &amp; Brew
        </Text>

        {/* Left Arm */}
        <group position={[-0.22, 0.72, 0]} rotation={[0, 0, 0.2]}>
          <mesh position={[0, -0.14, 0]} castShadow>
            <capsuleGeometry args={[0.045, 0.2, 6, 8]} />
            <meshStandardMaterial color="#FDF6EE" roughness={0.75} />
          </mesh>
          <mesh position={[0, -0.27, 0]}>
            <sphereGeometry args={[0.048, 10, 10]} />
            <meshStandardMaterial color="#F7D6C4" roughness={0.62} />
          </mesh>
        </group>

        {/* Right Waving Arm */}
        <group ref={waveArmRef} position={[0.22, 0.75, 0.04]}>
          <mesh position={[0, -0.12, 0]} castShadow>
            <capsuleGeometry args={[0.045, 0.18, 6, 8]} />
            <meshStandardMaterial color="#FDF6EE" roughness={0.75} />
          </mesh>
          <mesh position={[0, -0.25, 0]}>
            <sphereGeometry args={[0.048, 10, 10]} />
            <meshStandardMaterial color="#F7D6C4" roughness={0.62} />
          </mesh>
        </group>

        {/* Chibi Head */}
        <group position={[0, 1.06, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.24, 20, 20]} />
            <meshStandardMaterial color="#F7D6C4" roughness={0.58} />
          </mesh>
          {/* Rosy Cheeks */}
          {[-0.12, 0.12].map((cx, i) => (
            <mesh key={i} position={[cx, -0.04, 0.205]}>
              <sphereGeometry args={[0.038, 10, 10]} />
              <meshStandardMaterial color="#F29DAA" roughness={0.7} />
            </mesh>
          ))}
          {/* Friendly Eyes */}
          {[-0.08, 0.08].map((ex, i) => (
            <mesh key={i} position={[ex, 0.02, 0.22]}>
              <sphereGeometry args={[0.024, 10, 10]} />
              <meshStandardMaterial color="#2A1B14" roughness={0.25} />
            </mesh>
          ))}
          {/* Espresso Bob Hair */}
          <mesh position={[0, 0.06, -0.03]} castShadow>
            <sphereGeometry args={[0.255, 18, 18, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
            <meshStandardMaterial color="#3B241A" roughness={0.72} />
          </mesh>
          {/* Pastel Rose Hairclip */}
          <mesh position={[0.18, 0.14, 0.12]} rotation={[0.2, 0.4, 0]}>
            <sphereGeometry args={[0.042, 10, 10]} />
            <meshStandardMaterial color="#D9778A" roughness={0.48} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export function CoffeeBarModel({ placement }: { placement: LayoutFurniturePlacement }) {
  const theme = THEME_PRESETS[useSceneStore((s) => s.themeId)];
  const lighting = LIGHTING_PRESETS[useSceneStore((s) => s.timeOfDay)];
  const selectHotspot = useInteractionStore((s) => s.selectHotspot);
  const showToast = useInteractionStore((s) => s.showToast);

  const woodPrimary = useMemo(() => getWoodTextureSet(theme.woodPrimary), [theme.woodPrimary]);
  const woodSecondary = useMemo(
    () => getWoodTextureSet(theme.woodSecondary),
    [theme.woodSecondary],
  );
  const terrazzoTex = useMemo(() => getTerrazzoTexture(theme.counterTop), [theme.counterTop]);

  const slatsRef = useRef<THREE.InstancedMesh>(null);
  const slatCount = 16;

  useEffect(() => {
    if (!slatsRef.current) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < slatCount; i++) {
      dummy.position.set(-0.585, 0.52, -1.54 + i * 0.205);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      slatsRef.current.setMatrixAt(i, dummy.matrix);
    }
    slatsRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <group position={placement.position} rotation={[0, placement.rotationY, 0]}>
      <RoundedBox
        args={[1.15, 1.0, 3.36]}
        radius={0.025}
        smoothness={3}
        position={[0, 0.5, 0]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial map={woodPrimary.map} roughness={0.62} clearcoat={0.12} />
      </RoundedBox>

      {/* Brass kickplate */}
      <mesh position={[-0.58, 0.04, 0]}>
        <boxGeometry args={[0.02, 0.08, 3.32]} />
        <meshStandardMaterial color={theme.metalAccent} metalness={0.65} roughness={0.32} />
      </mesh>

      {/* 16 Instanced vertical fluted oak slats (1 draw call!) */}
      <instancedMesh ref={slatsRef} args={[undefined, undefined, slatCount]} castShadow frustumCulled={false}>
        <boxGeometry args={[0.032, 0.9, 0.072]} />
        <meshStandardMaterial map={woodSecondary.map} roughness={0.66} />
      </instancedMesh>

      {/* Terrazzo countertop slab */}
      <RoundedBox
        args={[1.3, 0.072, 3.48]}
        radius={0.02}
        smoothness={3}
        position={[-0.04, 1.035, 0]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          map={terrazzoTex}
          roughness={0.28}
          clearcoat={0.42}
          clearcoatRoughness={0.22}
        />
      </RoundedBox>

      {/* Dual-Group Commercial Espresso Machine */}
      <group position={[0.05, 1.07, 0.68]}>
        <RoundedBox args={[0.46, 0.46, 0.68]} radius={0.03} smoothness={3} position={[0, 0.23, 0]} castShadow>
          <meshPhysicalMaterial color="#E2E6E9" metalness={0.82} roughness={0.18} clearcoat={0.3} />
        </RoundedBox>
        {[-0.345, 0.345].map((zSide, idx) => (
          <RoundedBox key={idx} args={[0.38, 0.36, 0.02]} radius={0.01} position={[0, 0.23, zSide]}>
            <meshStandardMaterial map={woodSecondary.map} roughness={0.5} />
          </RoundedBox>
        ))}
        <RoundedBox args={[0.14, 0.12, 0.56]} radius={0.015} position={[-0.24, 0.33, 0]}>
          <meshStandardMaterial color="#3A2922" roughness={0.4} metalness={0.3} />
        </RoundedBox>
        {[-0.14, 0.14].map((zGrp, idx) => (
          <group key={idx} position={[-0.25, 0.24, zGrp]}>
            <mesh>
              <cylinderGeometry args={[0.042, 0.038, 0.045, 12]} />
              <meshStandardMaterial color="#C8CFD4" metalness={0.85} roughness={0.2} />
            </mesh>
            <mesh position={[-0.085, -0.01, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.012, 0.015, 0.12, 8]} />
              <meshStandardMaterial color="#4A2E20" roughness={0.45} />
            </mesh>
          </group>
        ))}
        <RoundedBox args={[0.18, 0.03, 0.58]} radius={0.008} position={[-0.26, 0.02, 0]}>
          <meshStandardMaterial color="#AEB6BC" metalness={0.75} roughness={0.3} />
        </RoundedBox>
        {[-0.18, 0, 0.18].map((z, idx) => (
          <mesh key={idx} geometry={PORCELAIN_CUP_GEOM} position={[0, 0.465, z]}>
            <meshPhysicalMaterial color="#FFFDF9" roughness={0.18} clearcoat={0.6} />
          </mesh>
        ))}
      </group>

      {/* Specialty syrup bottles & coffee bean tins next to bar */}
      {[-0.38, -0.28, -0.18].map((zBot, i) => (
        <mesh key={`syr-${i}`} position={[0.25, 1.18, zBot]}>
          <cylinderGeometry args={[0.028, 0.032, 0.22, 10]} />
          <meshPhysicalMaterial
            color={['#E89BAE', '#D4A55D', '#98B89A'][i]}
            roughness={0.14}
            clearcoat={0.8}
          />
        </mesh>
      ))}

      <LatteCupProp position={[-0.36, 1.072, 0.22]} rotationY={0.6} />

      {/* Burr Coffee Grinder */}
      <group position={[0.1, 1.07, -0.08]}>
        <RoundedBox args={[0.19, 0.28, 0.19]} radius={0.02} position={[0, 0.14, 0]}>
          <meshStandardMaterial color="#342823" roughness={0.38} metalness={0.25} />
        </RoundedBox>
        <mesh position={[0, 0.36, 0]}>
          <cylinderGeometry args={[0.088, 0.042, 0.17, 12]} />
          <meshPhysicalMaterial color="#E8D8C8" roughness={0.08} clearcoat={0.9} transparent opacity={0.46} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.33, 0]}>
          <cylinderGeometry args={[0.068, 0.038, 0.095, 12]} />
          <meshStandardMaterial color="#4A2D1B" roughness={0.72} />
        </mesh>
      </group>

      {/* Glass Pastry Vitrine */}
      <group position={[-0.1, 1.07, -0.96]}>
        <RoundedBox args={[0.56, 0.04, 0.94]} radius={0.01} smoothness={2} position={[0, 0.02, 0]}>
          <meshStandardMaterial map={woodSecondary.map} roughness={0.6} />
        </RoundedBox>
        {/* Middle glass shelf with timber side brackets */}
        <mesh position={[0, 0.24, 0]}>
          <boxGeometry args={[0.5, 0.012, 0.88]} />
          <meshPhysicalMaterial color="#E4F4F9" roughness={0.06} clearcoat={0.9} transparent opacity={0.38} depthWrite={false} />
        </mesh>
        {[-0.43, 0.43].map((zBr, bIdx) => (
          <mesh key={`br-${bIdx}`} position={[0, 0.232, zBr]}>
            <boxGeometry args={[0.52, 0.022, 0.024]} />
            <meshStandardMaterial map={woodSecondary.map} roughness={0.6} />
          </mesh>
        ))}
        <RoundedBox args={[0.56, 0.46, 0.94]} radius={0.018} smoothness={2} position={[0, 0.25, 0]}>
          <meshPhysicalMaterial color="#ECF7FA" roughness={0.06} metalness={0.08} clearcoat={1} clearcoatRoughness={0.05} transparent opacity={0.28} depthWrite={false} />
        </RoundedBox>
        <CroissantProp position={[0, 0.042, -0.26]} rotationY={0.3} />
        <BerryCakeProp position={[0, 0.042, 0.02]} />
        <CroissantProp position={[0, 0.042, 0.28]} rotationY={-0.25} />
        <BerryCakeProp position={[0, 0.25, -0.16]} />
        <CroissantProp position={[0, 0.25, 0.18]} rotationY={0.15} />
      </group>

      {/* Compact Ceiling-Hung Chalkboard Menu centered cleanly over Coffee Bar */}
      <group position={[-0.12, 2.16, 0]}>
        {[-0.56, 0.56].map((zRod, i) => (
          <mesh key={`mrod-${i}`} position={[0, 0.83, zRod]}>
            <cylinderGeometry args={[0.008, 0.008, 0.98, 6]} />
            <meshStandardMaterial color="#3A2D28" metalness={0.5} roughness={0.45} />
          </mesh>
        ))}
        <RoundedBox args={[0.055, 0.72, 1.52]} radius={0.015} castShadow>
          <meshStandardMaterial map={woodSecondary.map} roughness={0.65} />
        </RoundedBox>
        <mesh position={[-0.02, 0, 0]}>
          <boxGeometry args={[0.026, 0.62, 1.4]} />
          <meshStandardMaterial color="#272D2A" roughness={0.92} />
        </mesh>
        <Text
          position={[-0.038, 0.17, 0]}
          rotation={[0, -Math.PI / 2, 0]}
          fontSize={0.09}
          color="#FFF7E6"
          anchorX="center"
          maxWidth={1.32}
        >
          MENU HÔM NAY
        </Text>
        <Text
          position={[-0.038, -0.08, 0]}
          rotation={[0, -Math.PI / 2, 0]}
          fontSize={0.054}
          color="#F3D9D4"
          anchorX="center"
          textAlign="center"
          maxWidth={1.32}
        >
          {'Rose Latte · Cà Phê Kem Muối\nTrà Hoa Cúc Mật Ong · Croissant Bơ'}
        </Text>
      </group>

      {/* 2 Brass Pendant Lamps */}
      {[-0.85, 0.85].map((zOff, idx) => (
        <group key={idx} position={[-0.22, 2.38, zOff]}>
          <mesh position={[0, 0.5, 0]}>
            <cylinderGeometry args={[0.006, 0.006, 1.0, 6]} />
            <meshStandardMaterial color="#3A2D28" roughness={0.7} />
          </mesh>
          <mesh>
            <coneGeometry args={[0.19, 0.18, 18, 1, true]} />
            <meshPhysicalMaterial color={theme.metalAccent} roughness={0.36} metalness={0.42} clearcoat={0.2} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, -0.05, 0]}>
            <sphereGeometry args={[0.052, 10, 10]} />
            <meshStandardMaterial
              color={lighting.lampsOn ? '#FFF4CC' : '#F3ECE2'}
              emissive={lighting.lampsOn ? '#FFB74D' : '#3A2C1E'}
              emissiveIntensity={lighting.lampsOn ? 2.8 : 0.1}
              roughness={0.18}
            />
          </mesh>
        </group>
      ))}

      <ChibiBarista
        onOrderClick={() => {
          selectHotspot({ kind: 'bar', titleVi: placement.labelVi });
          showToast('Xin chào! Mời bạn chọn đồ uống & bánh tại quầy Bloom & Brew ☕');
        }}
      />

      <HotspotMarker
        position={[-0.65, 1.55, 0.15]}
        label="Quầy Gọi Cafe & Bánh (Order Tầng 1)"
        accentColor="#D89B5E"
        selection={{ kind: 'bar', titleVi: placement.labelVi }}
      />
    </group>
  );
}
