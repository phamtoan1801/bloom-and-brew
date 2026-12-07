import { useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import { LIGHTING_PRESETS } from '../../config/lightingPresets';
import { getEffectiveShopDimensions } from '../../config/shopDimensions';
import { THEME_PRESETS } from '../../config/themes';
import { getWoodTextureSet } from '../../engine/proceduralTextures';
import { FLOOR2_ELEVATION, getStaircaseSpec } from '../../engine/spatialNavigation';
import { useLayoutStore } from '../../stores/useLayoutStore';
import { useNavigationStore } from '../../stores/useNavigationStore';
import { useSceneStore } from '../../stores/useSceneStore';
import { FREE_GLB_MODELS, GlbFurnitureModel } from './GlbFurnitureModel';
import { InstancedShelfBlooms } from './FlowerMesh';

function PendantLamp({
  position,
  cordLength = 0.65,
  active,
  metalColor,
}: {
  position: [number, number, number];
  cordLength?: number;
  active: boolean;
  metalColor: string;
}) {
  return (
    <group position={position}>
      <mesh position={[0, cordLength, 0]}>
        <cylinderGeometry args={[0.048, 0.056, 0.024, 12]} />
        <meshStandardMaterial color="#3A2D28" roughness={0.65} />
      </mesh>
      <mesh position={[0, cordLength / 2, 0]}>
        <cylinderGeometry args={[0.006, 0.006, cordLength, 6]} />
        <meshStandardMaterial color="#3A2D28" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.04, 0]}>
        <coneGeometry args={[0.16, 0.14, 18, 1, true]} />
        <meshStandardMaterial color={metalColor} metalness={0.55} roughness={0.34} side={2} />
      </mesh>
      <mesh position={[0, 0.005, 0]}>
        <sphereGeometry args={[0.045, 10, 10]} />
        <meshStandardMaterial
          color="#FFF3D4"
          emissive="#FFB95C"
          emissiveIntensity={active ? 2.6 : 0.15}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
}

/**
 * Rich interior decoration layer across Floor 1 & Floor 2:
 * Layout-aware placement ensures zero floating or colliding props across Layouts A-D.
 */
export function ShopInteriorDecor() {
  const activeLayout = useLayoutStore((s) => s.activeLayout);
  const viewFloor = useSceneStore((s) => s.viewFloor);
  const timeOfDay = useSceneStore((s) => s.timeOfDay);
  const themeId = useSceneStore((s) => s.themeId);
  const navMode = useNavigationStore((s) => s.mode);

  const dims = useMemo(() => getEffectiveShopDimensions(activeLayout), [activeLayout]);
  const stairs = useMemo(() => getStaircaseSpec(dims), [dims]);
  const theme = THEME_PRESETS[themeId];
  const lighting = LIGHTING_PRESETS[timeOfDay];

  const woodPrimary = useMemo(() => getWoodTextureSet(theme.woodPrimary), [theme.woodPrimary]);
  const woodSecondary = useMemo(() => getWoodTextureSet(theme.woodSecondary), [theme.woodSecondary]);

  const isCutaway = navMode === 'overview';
  const showFloor2 = !(isCutaway && viewFloor === 'floor1');

  const { width: W, length: L } = dims;
  const f2Y = FLOOR2_ELEVATION + 0.002;

  const workbenchItem = activeLayout.items.find((i) => i.catalogId === 'cat_workbench');
  const islandX = -W * 0.16;
  const islandZ = 0.25;
  const canPlaceIsland = !activeLayout.items.some(
    (it) =>
      (it.floor ?? 1) === 1 &&
      Math.hypot(it.position[0] - islandX, it.position[2] - islandZ) < 1.55,
  );
  const floor2Items = activeLayout.items.filter((i) => (i.floor ?? 1) === 2);
  const sofaItem = floor2Items.find((i) => i.catalogId === 'cat_sofa_lounge');
  const sheenChairCandidates =
    activeLayout.id === 'layout_a' && sofaItem
      ? [
          {
            pos: [sofaItem.position[0] - 1.2, f2Y, sofaItem.position[2] + 1.35] as [number, number, number],
            rotY: 0.78,
          },
          {
            pos: [sofaItem.position[0] + 1.2, f2Y, sofaItem.position[2] + 1.35] as [number, number, number],
            rotY: -0.78,
          },
        ].filter(
          (ch) =>
            !floor2Items.some(
              (it) => Math.hypot(ch.pos[0] - it.position[0], ch.pos[2] - it.position[2]) < 1.38,
            ),
        )
      : [];

  // Place Floor 2 credenza console on solid back wall clear of stairwell cutout, frames & Floor 2 furniture
  const consoleZ = -L / 2 + 0.34;
  const maxConsoleX = stairs.minX - 0.95;
  const consoleCandidates = [
    Math.min(maxConsoleX, Math.max(W * 0.2, 1.35)),
    Math.min(maxConsoleX, 0.45),
    -W * 0.22,
  ].filter((cx) => cx <= maxConsoleX);
  const consoleX =
    consoleCandidates.find(
      (cx) =>
        !floor2Items.some(
          (it) => Math.hypot(cx - it.position[0], consoleZ - it.position[2]) < 1.35,
        ),
    ) ?? null;
  const canPlaceConsole = consoleX !== null;

  const ledgeX = -W / 2 + 0.24;
  const ledgeZ = [-L * 0.18, L * 0.12].find(
    (lz) =>
      !floor2Items.some(
        (it) => Math.hypot(-W / 2 + 0.4 - it.position[0], lz - it.position[2]) < 1.2,
      ),
  );
  const f2RightPlantX = Math.min(1.45, stairs.minX - 0.6);

  return (
    <group name="ShopInteriorDecor">
      {/* ==================== FLOOR 1 DECOR (y = 0) ==================== */}
      <GlbFurnitureModel
        url={FREE_GLB_MODELS.pottedPlant}
        position={[-W / 2 + 0.56, 0, L / 2 - 0.65]}
        targetHeight={1.06}
        castShadow={false}
      />
      <GlbFurnitureModel
        url={FREE_GLB_MODELS.pottedPlant}
        position={[W / 2 - 0.56, 0, L / 2 - 0.65]}
        rotation={[0, -0.8, 0]}
        targetHeight={1.04}
        castShadow={false}
        hideOnLow
      />

      {/* 2-Tier Boutique Floral Display Island (rendered only when clear of Floor 1 tables/workbenches) */}
      {canPlaceIsland && (
        <group position={[islandX, 0, islandZ]}>
          <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.42, 0.46, 0.48, 22]} />
            <meshPhysicalMaterial color="#F7EFE4" roughness={0.62} clearcoat={0.14} />
          </mesh>
          <mesh position={[0, 0.49, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.46, 0.44, 0.04, 22]} />
            <meshPhysicalMaterial map={woodPrimary.map} roughness={0.5} clearcoat={0.22} />
          </mesh>
          <mesh position={[0, 0.68, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.24, 0.27, 0.36, 18]} />
            <meshPhysicalMaterial color="#F7EFE4" roughness={0.62} clearcoat={0.14} />
          </mesh>
          <mesh position={[0, 0.87, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.28, 0.26, 0.035, 18]} />
            <meshPhysicalMaterial map={woodPrimary.map} roughness={0.5} clearcoat={0.22} />
          </mesh>
          <GlbFurnitureModel
            url={FREE_GLB_MODELS.glassVaseFlowers}
            position={[0, 0.888, 0]}
            targetHeight={0.44}
            castShadow={false}
          />
          {[
            { pos: [-0.28, 0.51, 0.12] as [number, number, number], color: '#C98463' },
            { pos: [0.27, 0.51, 0.14] as [number, number, number], color: '#E8D8C8' },
            { pos: [0.02, 0.51, -0.28] as [number, number, number], color: '#D89E82' },
          ].map((pot, i) => (
            <mesh key={`ispot-${i}`} position={[pot.pos[0], pot.pos[1] + 0.08, pot.pos[2]]}>
              <cylinderGeometry args={[0.075, 0.058, 0.16, 12]} />
              <meshStandardMaterial color={pot.color} roughness={0.58} />
            </mesh>
          ))}
          <InstancedShelfBlooms
            bouquets={[
              { position: [-0.28, 0.49, 0.12], colorHex: '#F2BD39', secondaryHex: '#5C3A21', species: 'sunflower', scale: 0.72 },
              { position: [0.27, 0.49, 0.14], colorHex: '#8EBDE0', secondaryHex: '#D7ECF9', species: 'hydrangea', scale: 0.72 },
              { position: [0.02, 0.49, -0.28], colorHex: '#9B82C9', secondaryHex: '#D4C6EE', species: 'lavender', scale: 0.76 },
            ]}
          />
          <RoundedBox args={[0.26, 0.18, 0.26]} radius={0.015} position={[0.6, 0.09, 0.16]}>
            <meshStandardMaterial color="#F1C3CC" roughness={0.72} />
          </RoundedBox>
          <RoundedBox args={[0.2, 0.14, 0.2]} radius={0.015} position={[0.6, 0.25, 0.16]} rotation={[0, 0.4, 0]}>
            <meshStandardMaterial color="#F8E7D2" roughness={0.72} />
          </RoundedBox>
        </group>
      )}

      {/* Cozy Multi-Zone Under-Stair Florist & Reading Nook bounded strictly under stair slope */}
      <group position={[(stairs.minX + stairs.maxX) / 2, 0, 0]}>
        {/* Tall Rear Zone (high headroom ~2.4m): Bookcase + Radio + Warm Lamp */}
        <GlbFurnitureModel
          url={FREE_GLB_MODELS.decorBookcase}
          position={[0.04, 0, stairs.endZ + 0.45]}
          rotation={[0, -Math.PI / 2, 0]}
          targetHeight={1.55}
          castShadow={false}
        />
        <GlbFurnitureModel
          url={FREE_GLB_MODELS.decorRadio}
          position={[-0.08, 0.84, stairs.endZ + 0.36]}
          rotation={[0, -Math.PI / 2, 0]}
          targetHeight={0.22}
          castShadow={false}
        />
        <GlbFurnitureModel
          url={FREE_GLB_MODELS.decorLamp2}
          position={[-0.06, 1.55, stairs.endZ + 0.54]}
          targetHeight={0.44}
          emissiveTint="#FFD086"
          emissiveIntensity={lighting.lampsOn ? 1.25 : 0.12}
          castShadow={false}
        />

        {/* Mid Reading Zone (headroom ~1.75m): Woven Rug + Cushioned Chair + Side Stool + Open Book + Candle */}
        <mesh position={[-0.06, 0.008, stairs.endZ + 1.48]} receiveShadow>
          <cylinderGeometry args={[0.56, 0.56, 0.014, 24]} />
          <meshStandardMaterial color="#EFE3D5" roughness={0.92} />
        </mesh>
        <GlbFurnitureModel
          url={FREE_GLB_MODELS.decorChair}
          position={[0.02, 0.015, stairs.endZ + 1.25]}
          rotation={[0, -0.55, 0]}
          targetHeight={0.8}
          castShadow={false}
        />
        <GlbFurnitureModel
          url={FREE_GLB_MODELS.decorStool}
          position={[-0.14, 0.015, stairs.endZ + 1.84]}
          targetHeight={0.42}
          castShadow={false}
        />
        <GlbFurnitureModel
          url={FREE_GLB_MODELS.decorBookOpen}
          position={[-0.14, 0.435, stairs.endZ + 1.84]}
          rotation={[0, 0.4, 0]}
          targetHeight={0.08}
          castShadow={false}
        />
        <GlbFurnitureModel
          url={FREE_GLB_MODELS.hurricaneCandle}
          position={[0.16, 0.015, stairs.endZ + 1.78]}
          targetHeight={0.22}
          emissiveTint="#FFC36B"
          emissiveIntensity={lighting.lampsOn ? 1.15 : 0.12}
          castShadow={false}
        />

        {/* Front Low Zone (headroom ~1.10m): Florist Crate + Botanical Plant */}
        <GlbFurnitureModel
          url={FREE_GLB_MODELS.decorCrate}
          position={[0.04, 0, stairs.endZ + 2.38]}
          rotation={[0, 0.2, 0]}
          targetHeight={0.38}
          castShadow={false}
        />
        <GlbFurnitureModel
          url={FREE_GLB_MODELS.decorPlant}
          position={[-0.12, 0, stairs.endZ + 2.68]}
          targetHeight={0.68}
          castShadow={false}
        />
      </group>

      {/* Workbench Pendant Lamps anchored to ceiling slab above actual workbench */}
      {!isCutaway && workbenchItem && [-0.36, 0.36].map((zOff, i) => (
        <PendantLamp
          key={`wb-p-${i}`}
          position={[workbenchItem.position[0], 2.48, workbenchItem.position[2] + zOff]}
          cordLength={1.0}
          active={lighting.lampsOn}
          metalColor="#C98872"
        />
      ))}

      {/* ==================== FLOOR 2 CAFE LOUNGE & LIBRARY DECOR ==================== */}
      {showFloor2 && (
        <group name="Floor2RichDecor">
          {/* GLB Sheen Armchairs flanking the main Lounge Sofa when clear of dining tables */}
          {sheenChairCandidates.map((ch, idx) => (
            <GlbFurnitureModel
              key={`sheen-${idx}`}
              url={FREE_GLB_MODELS.sheenChair}
              position={ch.pos}
              rotation={[0, ch.rotY, 0]}
              targetHeight={0.84}
            />
          ))}

          {/* Solid Back-Wall Tea & Vinyl Credenza Console + Mounted Gold Mirror (clear of stairwell) */}
          {canPlaceConsole && consoleX !== null && (
            <group position={[consoleX, f2Y, consoleZ]}>
              <RoundedBox args={[1.45, 0.82, 0.44]} radius={0.02} smoothness={2} position={[0, 0.41, 0]} receiveShadow>
                <meshPhysicalMaterial map={woodSecondary.map} roughness={0.58} clearcoat={0.14} />
              </RoundedBox>
              <RoundedBox args={[1.5, 0.04, 0.48]} radius={0.01} position={[0, 0.83, 0]}>
                <meshPhysicalMaterial map={woodPrimary.map} roughness={0.48} clearcoat={0.25} />
              </RoundedBox>
              <mesh position={[0, 1.56, -0.24]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.42, 0.42, 0.03, 28]} />
                <meshStandardMaterial color={theme.metalAccent} metalness={0.72} roughness={0.28} />
              </mesh>
              <mesh position={[0, 1.56, -0.222]}>
                <circleGeometry args={[0.37, 28]} />
                <meshPhysicalMaterial color="#ECE6DD" metalness={0.85} roughness={0.08} clearcoat={1} />
              </mesh>
              <GlbFurnitureModel
                url={FREE_GLB_MODELS.artisanLamp}
                position={[-0.44, 0.85, 0]}
                targetHeight={0.45}
                emissiveTint="#FFD086"
                emissiveIntensity={lighting.lampsOn ? 1.25 : 0.08}
                castShadow={false}
              />
              <GlbFurnitureModel
                url={FREE_GLB_MODELS.hurricaneCandle}
                position={[0.42, 0.85, 0.04]}
                targetHeight={0.24}
                emissiveTint="#FFBD63"
                emissiveIntensity={lighting.candlesOn ? 1.35 : 0.08}
                castShadow={false}
              />
              <GlbFurnitureModel
                url={FREE_GLB_MODELS.decorCupcake}
                position={[0.24, 0.85, 0.08]}
                targetHeight={0.14}
                castShadow={false}
              />
              <RoundedBox args={[0.36, 0.06, 0.32]} radius={0.01} position={[0.02, 0.88, 0]}>
                <meshStandardMaterial color="#3A2D28" roughness={0.45} />
              </RoundedBox>
              <mesh position={[-0.02, 0.916, -0.01]}>
                <cylinderGeometry args={[0.13, 0.13, 0.01, 20]} />
                <meshStandardMaterial color="#18181B" roughness={0.35} metalness={0.2} />
              </mesh>
            </group>
          )}

          {/* 3 Potted Indoor Botanical Plants along Floor 2 Corners */}
          <GlbFurnitureModel
            url={FREE_GLB_MODELS.pottedPlant}
            position={[-1.45, f2Y, L / 2 - 0.56]}
            targetHeight={1.12}
            castShadow={false}
          />
          <GlbFurnitureModel
            url={FREE_GLB_MODELS.pottedPlant}
            position={[f2RightPlantX, f2Y, L / 2 - 0.56]}
            rotation={[0, -1.2, 0]}
            targetHeight={1.1}
            castShadow={false}
            hideOnLow
          />
          <GlbFurnitureModel
            url={FREE_GLB_MODELS.decorLamp}
            position={[-W / 2 + 0.55, f2Y, 0.95]}
            rotation={[0, 1.4, 0]}
            targetHeight={0.92}
            castShadow={false}
            hideOnLow
          />

          {/* Open-Slat Oak Screen anchored beside stairwell across all 4 layouts */}
          <group position={[stairs.minX - 0.12, f2Y, (stairs.startZ + stairs.endZ) / 2]}>
            <RoundedBox args={[0.08, 0.06, 1.32]} radius={0.01} position={[0, 0.03, 0]}>
              <meshStandardMaterial map={woodSecondary.map} roughness={0.62} />
            </RoundedBox>
            <RoundedBox args={[0.08, 0.06, 1.32]} radius={0.01} position={[0, 3.35, 0]}>
              <meshStandardMaterial map={woodSecondary.map} roughness={0.62} />
            </RoundedBox>
            {Array.from({ length: 7 }).map((_, i) => (
              <mesh key={`slat-${i}`} position={[0, 1.69, -0.54 + i * 0.18]}>
                <boxGeometry args={[0.036, 3.28, 0.048]} />
                <meshStandardMaterial map={woodPrimary.map} roughness={0.58} />
              </mesh>
            ))}
          </group>

          {/* Wall Floating Botanical Ledge clear of framed left-wall painting & bookshelves */}
          {ledgeZ !== undefined && (
            <group position={[ledgeX, f2Y + 1.32, ledgeZ]}>
            <RoundedBox args={[0.24, 0.045, 1.9]} radius={0.008}>
              <meshStandardMaterial map={woodSecondary.map} roughness={0.58} />
            </RoundedBox>
            {[-0.65, -0.18, 0.28, 0.72].map((zOff, i) => (
              <group key={`mini-pot-${i}`} position={[0, 0.024, zOff]}>
                <mesh position={[0, 0.065, 0]}>
                  <cylinderGeometry args={[0.065, 0.05, 0.13, 12]} />
                  <meshStandardMaterial color={i % 2 === 0 ? '#E8C5B0' : '#DCE8DD'} roughness={0.7} />
                </mesh>
                <mesh position={[0, 0.16, 0]}>
                  <dodecahedronGeometry args={[0.085, 0]} />
                  <meshStandardMaterial color={i % 2 === 0 ? '#6C9A67' : '#85AF7E'} roughness={0.8} />
                </mesh>
              </group>
            ))}
            </group>
          )}

          {/* Hanging Chandelier Pendants reaching roof ceiling (hidden during cutaway) */}
          {!isCutaway &&
            [-1.6, 0.2, 1.9].map((zPos, i) => (
              <PendantLamp
                key={`f2-p-${i}`}
                position={[-W * 0.12, FLOOR2_ELEVATION + 2.48, zPos]}
                cordLength={1.45}
                active={lighting.lampsOn}
                metalColor="#D4AF6A"
              />
            ))}
        </group>
      )}
    </group>
  );
}
