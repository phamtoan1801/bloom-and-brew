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
import { FREE_GLB_MODELS, GlbFurnitureModel } from '../GlbFurnitureModel';
import { BerryCakeProp, CroissantProp, LatteCupProp, PORCELAIN_CUP_GEOM } from './TableProps';

/**
 * Stylized Chibi Barista (~1.68m tall) positioned in the open center ordering bay
 * so her apron, torso, waving hand, and head rise cleanly above the 0.94m counter.
 */
function ChibiBarista({ onOrderClick }: { onOrderClick: () => void }) {
  const bodyRef = useRef<THREE.Group>(null);
  const waveArmRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (bodyRef.current) {
      bodyRef.current.position.y = Math.sin(t * 2.0) * 0.012;
      bodyRef.current.rotation.y = Math.sin(t * 0.65) * 0.07;
    }
    if (waveArmRef.current) {
      waveArmRef.current.rotation.z = -0.42 + Math.sin(t * 3.1) * 0.2;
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
      position={[0.66, 0.025, 0.04]}
      rotation={[0, -Math.PI / 2, 0]}
      onClick={handleClick}
    >
      <group ref={bodyRef}>
        {/* Shoes & Legs */}
        {[-0.095, 0.095].map((xOff, i) => (
          <group key={i} position={[xOff, 0, 0]}>
            <mesh position={[0, 0.05, 0.02]} castShadow>
              <boxGeometry args={[0.1, 0.09, 0.16]} />
              <meshStandardMaterial color="#3D281F" roughness={0.68} />
            </mesh>
            <mesh position={[0, 0.34, 0]} castShadow>
              <cylinderGeometry args={[0.052, 0.048, 0.52, 10]} />
              <meshStandardMaterial color="#5D4B42" roughness={0.78} />
            </mesh>
          </group>
        ))}

        {/* Warm Cream Blouse Torso (y = 0.60..1.20, clearly visible above 0.94m counter) */}
        <RoundedBox args={[0.38, 0.52, 0.24]} radius={0.075} smoothness={3} position={[0, 0.94, 0]} castShadow>
          <meshStandardMaterial color="#FDF6EE" roughness={0.72} />
        </RoundedBox>

        {/* Sage-Green Bloom & Brew Linen Apron */}
        <RoundedBox args={[0.39, 0.6, 0.25]} radius={0.045} smoothness={2} position={[0, 0.88, 0.015]} castShadow>
          <meshStandardMaterial color="#5A7D5C" roughness={0.82} />
        </RoundedBox>
        {/* Apron Neck Strap & Waist Ties */}
        <mesh position={[0, 1.18, 0.04]}>
          <torusGeometry args={[0.1, 0.014, 6, 14, Math.PI]} />
          <meshStandardMaterial color="#4A6B4C" roughness={0.8} />
        </mesh>
        {/* Apron Pocket */}
        <RoundedBox args={[0.2, 0.12, 0.03]} radius={0.015} position={[0, 0.78, 0.14]} castShadow>
          <meshStandardMaterial color="#4A6B4C" roughness={0.84} />
        </RoundedBox>
        <Text
          position={[0, 1.07, 0.145]}
          fontSize={0.04}
          color="#FFFDF8"
          anchorX="center"
          anchorY="middle"
        >
          Bloom &amp; Brew
        </Text>

        {/* Left Arm holding tiny saucer/cup */}
        <group position={[-0.24, 1.08, 0.04]} rotation={[0.35, 0, 0.22]}>
          <mesh position={[0, -0.14, 0]} castShadow>
            <capsuleGeometry args={[0.048, 0.22, 6, 8]} />
            <meshStandardMaterial color="#FDF6EE" roughness={0.72} />
          </mesh>
          <mesh position={[0, -0.28, 0]}>
            <sphereGeometry args={[0.052, 10, 10]} />
            <meshStandardMaterial color="#F7D6C4" roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.25, 0.06]} geometry={PORCELAIN_CUP_GEOM}>
            <meshPhysicalMaterial color="#FFFDF9" roughness={0.2} clearcoat={0.5} />
          </mesh>
        </group>

        {/* Right Waving Arm */}
        <group ref={waveArmRef} position={[0.24, 1.12, 0.04]}>
          <mesh position={[0, -0.13, 0]} castShadow>
            <capsuleGeometry args={[0.048, 0.2, 6, 8]} />
            <meshStandardMaterial color="#FDF6EE" roughness={0.72} />
          </mesh>
          <mesh position={[0, -0.26, 0]}>
            <sphereGeometry args={[0.052, 10, 10]} />
            <meshStandardMaterial color="#F7D6C4" roughness={0.6} />
          </mesh>
        </group>

        {/* Chibi Head (centered at y = 1.44m, well above counter & espresso machine) */}
        <group position={[0, 1.44, 0.01]}>
          <mesh castShadow>
            <sphereGeometry args={[0.26, 22, 22]} />
            <meshStandardMaterial color="#F7D6C4" roughness={0.56} />
          </mesh>
          {/* Rosy Cheeks */}
          {[-0.13, 0.13].map((cx, i) => (
            <mesh key={i} position={[cx, -0.045, 0.22]}>
              <sphereGeometry args={[0.042, 10, 10]} />
              <meshStandardMaterial color="#F29DAA" roughness={0.7} />
            </mesh>
          ))}
          {/* Friendly Sparkling Eyes */}
          {[-0.088, 0.088].map((ex, i) => (
            <group key={i} position={[ex, 0.02, 0.24]}>
              <mesh>
                <sphereGeometry args={[0.026, 10, 10]} />
                <meshStandardMaterial color="#2A1B14" roughness={0.22} />
              </mesh>
              <mesh position={[0.008, 0.009, 0.02]}>
                <sphereGeometry args={[0.008, 6, 6]} />
                <meshBasicMaterial color="#FFFFFF" />
              </mesh>
            </group>
          ))}
          {/* Gentle Smile Arc */}
          <mesh position={[0, -0.06, 0.245]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.036, 0.007, 6, 12, Math.PI]} />
            <meshStandardMaterial color="#A85C54" roughness={0.6} />
          </mesh>
          {/* Espresso Bob Hair + Side Locks */}
          <mesh position={[0, 0.06, -0.03]} castShadow>
            <sphereGeometry args={[0.275, 20, 20, 0, Math.PI * 2, 0, Math.PI * 0.64]} />
            <meshStandardMaterial color="#3B241A" roughness={0.7} />
          </mesh>
          {[-0.21, 0.21].map((hx, i) => (
            <mesh key={`lock-${i}`} position={[hx, -0.05, 0.06]} castShadow>
              <capsuleGeometry args={[0.065, 0.16, 6, 8]} />
              <meshStandardMaterial color="#3B241A" roughness={0.7} />
            </mesh>
          ))}
          {/* Pastel Rose Hairclip */}
          <mesh position={[0.2, 0.14, 0.13]} rotation={[0.2, 0.4, 0]}>
            <sphereGeometry args={[0.046, 10, 10]} />
            <meshStandardMaterial color="#D9778A" roughness={0.45} />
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
      dummy.position.set(-0.445, 0.46, -1.54 + i * 0.205);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      slatsRef.current.setMatrixAt(i, dummy.matrix);
    }
    slatsRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <group position={placement.position} rotation={[0, placement.rotationY, 0]}>
      {/* Slim 0.86m Counter Base (height 0.88m) opening a clean aisle behind the bar */}
      <RoundedBox
        args={[0.86, 0.88, 3.36]}
        radius={0.024}
        smoothness={3}
        position={[0, 0.44, 0]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial map={woodPrimary.map} roughness={0.6} clearcoat={0.14} />
      </RoundedBox>

      {/* Brushed Brass Kickplate */}
      <mesh position={[-0.44, 0.04, 0]}>
        <boxGeometry args={[0.02, 0.08, 3.32]} />
        <meshStandardMaterial color={theme.metalAccent} metalness={0.72} roughness={0.28} />
      </mesh>

      {/* 16 Instanced Vertical Fluted Oak Slats */}
      <instancedMesh ref={slatsRef} args={[undefined, undefined, slatCount]} castShadow frustumCulled={false}>
        <boxGeometry args={[0.03, 0.78, 0.072]} />
        <meshStandardMaterial map={woodSecondary.map} roughness={0.64} />
      </instancedMesh>

      {/* Recessed Warm Under-Counter LED Accent Strip */}
      <mesh position={[-0.45, 0.86, 0]}>
        <boxGeometry args={[0.025, 0.018, 3.36]} />
        <meshStandardMaterial
          color="#FFE9C2"
          emissive="#FFC678"
          emissiveIntensity={lighting.lampsOn ? 1.8 : 0.45}
          roughness={0.25}
        />
      </mesh>

      {/* Engraved Brass Front Nameplate */}
      <group position={[-0.465, 0.62, 0.04]} rotation={[0, -Math.PI / 2, 0]}>
        <RoundedBox args={[0.68, 0.14, 0.016]} radius={0.01} castShadow>
          <meshStandardMaterial color={theme.metalAccent} metalness={0.78} roughness={0.26} />
        </RoundedBox>
        <Text position={[0, 0, 0.012]} fontSize={0.042} color="#2D1D15" anchorX="center" anchorY="middle">
          BLOOM &amp; BREW · ESPRESSO
        </Text>
      </group>

      {/* Terrazzo Countertop Slab (top surface at y = 0.94m) */}
      <RoundedBox
        args={[0.98, 0.06, 3.48]}
        radius={0.02}
        smoothness={3}
        position={[-0.03, 0.91, 0]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          map={terrazzoTex}
          roughness={0.26}
          clearcoat={0.46}
          clearcoatRoughness={0.2}
        />
      </RoundedBox>

      {/* Anti-Fatigue Barista Floor Mat */}
      <RoundedBox args={[0.52, 0.025, 2.4]} radius={0.008} position={[0.68, 0.0125, 0.1]} receiveShadow>
        <meshStandardMaterial color="#2D2724" roughness={0.9} />
      </RoundedBox>

      {/* ==================== RIGHT ZONE: DUAL-GROUP ESPRESSO MACHINE & GRINDER ==================== */}
      <group position={[0.04, 0.94, 0.92]}>
        {/* Brushed Stainless Body */}
        <RoundedBox args={[0.44, 0.42, 0.68]} radius={0.03} smoothness={3} position={[0, 0.21, 0]} castShadow>
          <meshPhysicalMaterial color="#E5E9EC" metalness={0.86} roughness={0.16} clearcoat={0.35} />
        </RoundedBox>
        {/* Walnut Side Panels */}
        {[-0.345, 0.345].map((zSide, idx) => (
          <RoundedBox key={idx} args={[0.36, 0.34, 0.02]} radius={0.01} position={[0, 0.21, zSide]}>
            <meshStandardMaterial map={woodSecondary.map} roughness={0.48} />
          </RoundedBox>
        ))}
        {/* Espresso Head Facade + Pressure Gauge Dials */}
        <RoundedBox args={[0.13, 0.11, 0.56]} radius={0.015} position={[-0.22, 0.31, 0]}>
          <meshStandardMaterial color="#3A2922" roughness={0.38} metalness={0.32} />
        </RoundedBox>
        {[-0.2, 0.2].map((zDial, idx) => (
          <mesh key={`dial-${idx}`} position={[-0.29, 0.31, zDial]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.024, 0.024, 0.012, 14]} />
            <meshStandardMaterial color="#FFFDF8" roughness={0.2} />
          </mesh>
        ))}
        {/* Twin Groupheads + Brass Portafilters */}
        {[-0.14, 0.14].map((zGrp, idx) => (
          <group key={idx} position={[-0.24, 0.22, zGrp]}>
            <mesh>
              <cylinderGeometry args={[0.04, 0.036, 0.045, 12]} />
              <meshStandardMaterial color="#D4AF37" metalness={0.85} roughness={0.22} />
            </mesh>
            <mesh position={[-0.08, -0.01, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.011, 0.014, 0.12, 8]} />
              <meshStandardMaterial color="#4A2E20" roughness={0.42} />
            </mesh>
          </group>
        ))}
        {/* Stainless Steam Wand */}
        <mesh position={[-0.24, 0.2, 0.26]} rotation={[0.25, 0, 0.35]}>
          <cylinderGeometry args={[0.006, 0.005, 0.16, 8]} />
          <meshStandardMaterial color="#DCE2E6" metalness={0.9} roughness={0.15} />
        </mesh>
        {/* Drip Tray & Top Cup-Warmer Rail */}
        <RoundedBox args={[0.18, 0.026, 0.58]} radius={0.008} position={[-0.25, 0.015, 0]}>
          <meshStandardMaterial color="#B5BDC2" metalness={0.78} roughness={0.26} />
        </RoundedBox>
        {[-0.18, 0, 0.18].map((z, idx) => (
          <mesh key={idx} geometry={PORCELAIN_CUP_GEOM} position={[0, 0.425, z]}>
            <meshPhysicalMaterial color="#FFFDF9" roughness={0.16} clearcoat={0.65} />
          </mesh>
        ))}
      </group>

      {/* Brushed Steel Milk Frothing Pitcher + Tamper Station */}
      <group position={[-0.22, 0.94, 0.54]}>
        <mesh position={[0, 0.055, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.048, 0.11, 14]} />
          <meshStandardMaterial color="#D5DCE0" metalness={0.88} roughness={0.18} />
        </mesh>
        <mesh position={[0, 0.032, 0.11]}>
          <cylinderGeometry args={[0.026, 0.028, 0.064, 12]} />
          <meshStandardMaterial color="#5C3A28" roughness={0.48} />
        </mesh>
      </group>

      {/* Burr Coffee Grinder */}
      <group position={[0.08, 0.94, 1.44]}>
        <RoundedBox args={[0.18, 0.26, 0.18]} radius={0.02} position={[0, 0.13, 0]}>
          <meshStandardMaterial color="#342823" roughness={0.36} metalness={0.28} />
        </RoundedBox>
        <mesh position={[0, 0.34, 0]}>
          <cylinderGeometry args={[0.084, 0.04, 0.16, 12]} />
          <meshPhysicalMaterial color="#E8D8C8" roughness={0.08} clearcoat={0.9} transparent opacity={0.44} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.31, 0]}>
          <cylinderGeometry args={[0.064, 0.036, 0.09, 12]} />
          <meshStandardMaterial color="#4A2D1B" roughness={0.72} />
        </mesh>
      </group>

      {/* ==================== CENTER OPEN ORDERING BAY (LOW-PROFILE PROPS ONLY) ==================== */}
      {/* Sleek Angled POS iPad Tablet Stand */}
      <group position={[-0.14, 0.94, 0.24]} rotation={[0, -0.35, 0]}>
        <mesh position={[0, 0.015, 0]}>
          <boxGeometry args={[0.12, 0.02, 0.14]} />
          <meshStandardMaterial color="#C8CED2" metalness={0.75} roughness={0.25} />
        </mesh>
        <group position={[0, 0.11, 0]} rotation={[0, 0, -0.45]}>
          <RoundedBox args={[0.014, 0.16, 0.22]} radius={0.005}>
            <meshStandardMaterial color="#25282C" roughness={0.3} metalness={0.4} />
          </RoundedBox>
          <mesh position={[-0.008, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[0.19, 0.13]} />
            <meshStandardMaterial color="#FFFDF8" emissive="#FFE5C4" emissiveIntensity={0.65} roughness={0.2} />
          </mesh>
        </group>
      </group>

      {/* Pour-Over Dripper + Fresh Latte + Glass Tip Jar + CC0 Bud Vase */}
      <LatteCupProp position={[-0.28, 0.942, -0.02]} rotationY={0.5} />
      <mesh position={[-0.18, 0.99, -0.22]}>
        <cylinderGeometry args={[0.044, 0.048, 0.1, 12]} />
        <meshPhysicalMaterial color="#EDF6FA" roughness={0.08} clearcoat={0.9} transparent opacity={0.48} depthWrite={false} />
      </mesh>
      <GlbFurnitureModel
        url={FREE_GLB_MODELS.cafeVase}
        position={[-0.06, 0.94, -0.32]}
        targetHeight={0.22}
        castShadow={false}
      />

      {/* ==================== LEFT ZONE: ILLUMINATED GLASS PASTRY SHOWCASE (CC0 + PROCEDURAL) ==================== */}
      <group position={[-0.06, 0.94, -1.04]}>
        <RoundedBox args={[0.56, 0.04, 1.02]} radius={0.01} smoothness={2} position={[0, 0.02, 0]}>
          <meshStandardMaterial map={woodSecondary.map} roughness={0.58} />
        </RoundedBox>
        {/* Middle glass shelf with timber brackets */}
        <mesh position={[0, 0.24, 0]}>
          <boxGeometry args={[0.5, 0.012, 0.94]} />
          <meshPhysicalMaterial color="#E4F4F9" roughness={0.06} clearcoat={0.9} transparent opacity={0.38} depthWrite={false} />
        </mesh>
        {[-0.46, 0.46].map((zBr, bIdx) => (
          <mesh key={`br-${bIdx}`} position={[0, 0.232, zBr]}>
            <boxGeometry args={[0.52, 0.022, 0.024]} />
            <meshStandardMaterial map={woodSecondary.map} roughness={0.6} />
          </mesh>
        ))}
        {/* Warm Showcase Internal LED Strip */}
        <mesh position={[0, 0.455, 0]}>
          <boxGeometry args={[0.08, 0.012, 0.88]} />
          <meshStandardMaterial
            color="#FFF3D6"
            emissive="#FFC978"
            emissiveIntensity={lighting.lampsOn ? 2.1 : 0.85}
            roughness={0.2}
          />
        </mesh>
        {/* Brass Corner Trim + Clearcoat Glass Cover */}
        <RoundedBox args={[0.56, 0.46, 1.02]} radius={0.018} smoothness={2} position={[0, 0.25, 0]}>
          <meshPhysicalMaterial color="#ECF7FA" roughness={0.06} metalness={0.08} clearcoat={1} clearcoatRoughness={0.05} transparent opacity={0.26} depthWrite={false} />
        </RoundedBox>
        {/* Bottom Tier: CC0 Cake + Croissants */}
        <GlbFurnitureModel url={FREE_GLB_MODELS.cafeCake} position={[0, 0.04, -0.26]} targetHeight={0.14} castShadow={false} />
        <CroissantProp position={[0, 0.042, 0.04]} rotationY={0.25} />
        <BerryCakeProp position={[0, 0.042, 0.32]} />
        {/* Upper Tier: CC0 Cupcake & Donuts */}
        <GlbFurnitureModel url={FREE_GLB_MODELS.cafeDonut} position={[0, 0.246, -0.3]} targetHeight={0.065} castShadow={false} />
        <GlbFurnitureModel url={FREE_GLB_MODELS.cafeDonutPink} position={[0, 0.246, -0.06]} targetHeight={0.065} castShadow={false} />
        <GlbFurnitureModel url={FREE_GLB_MODELS.cafeCupcake} position={[0, 0.246, 0.16]} targetHeight={0.11} castShadow={false} />
        <GlbFurnitureModel url={FREE_GLB_MODELS.decorCupcake} position={[0, 0.246, 0.36]} targetHeight={0.11} castShadow={false} />
      </group>

      {/* ==================== BACK-BAR WALL FLOATING OAK SHELVES (HIGH CLEARANCE y = 1.86 & 2.26) ==================== */}
      <group position={[0.84, 0, 0]}>
        {[1.86, 2.26].map((shelfY, sIdx) => (
          <group key={`back-shelf-${sIdx}`} position={[0, shelfY, 0]}>
            <RoundedBox args={[0.24, 0.036, 2.5]} radius={0.008} castShadow>
              <meshStandardMaterial map={woodSecondary.map} roughness={0.58} />
            </RoundedBox>
            <mesh position={[-0.08, -0.022, 0]}>
              <boxGeometry args={[0.02, 0.008, 2.36]} />
              <meshStandardMaterial
                color="#FFF0CC"
                emissive="#FFC678"
                emissiveIntensity={lighting.lampsOn ? 1.5 : 0.4}
              />
            </mesh>
          </group>
        ))}
        {/* Syrup Bottles & Coffee Bean Canisters on Lower Shelf (y = 1.88) */}
        {[-0.85, -0.68, -0.51, -0.34].map((zSyr, i) => (
          <group key={`bsyr-${i}`} position={[0, 1.98, zSyr]}>
            <mesh>
              <cylinderGeometry args={[0.03, 0.034, 0.2, 10]} />
              <meshPhysicalMaterial
                color={['#E89BAE', '#D4A55D', '#8FB591', '#C88D6B'][i]}
                roughness={0.16}
                clearcoat={0.8}
              />
            </mesh>
            <mesh position={[0, 0.125, 0]}>
              <cylinderGeometry args={[0.008, 0.01, 0.05, 8]} />
              <meshStandardMaterial color={theme.metalAccent} metalness={0.7} roughness={0.3} />
            </mesh>
          </group>
        ))}
        {[0.35, 0.62, 0.88].map((zTin, i) => (
          <mesh key={`tin-${i}`} position={[0, 1.97, zTin]}>
            <cylinderGeometry args={[0.068, 0.068, 0.18, 14]} />
            <meshStandardMaterial color={['#4A3228', '#B8623B', '#5A7D5C'][i]} roughness={0.42} metalness={0.25} />
          </mesh>
        ))}
        {/* Upper Shelf Stacked Cups & Tea Canisters (y = 2.28) */}
        {[-0.6, -0.3, 0.0, 0.3, 0.6].map((zCup, i) => (
          <mesh key={`scup-${i}`} geometry={PORCELAIN_CUP_GEOM} position={[0, 2.28, zCup]}>
            <meshPhysicalMaterial color="#FFFDF9" roughness={0.18} clearcoat={0.6} />
          </mesh>
        ))}
      </group>

      {/* Compact Ceiling-Hung Chalkboard Menu centered cleanly over Coffee Bar */}
      <group position={[-0.1, 2.15, 0]}>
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
        <group key={idx} position={[-0.2, 2.38, zOff]}>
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
        position={[-0.56, 1.38, 0.12]}
        label="Quầy Gọi Cafe & Bánh (Order Tầng 1)"
        accentColor="#D89B5E"
        selection={{ kind: 'bar', titleVi: placement.labelVi }}
      />
    </group>
  );
}
