import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createLatheVaseGeometry } from '../../../engine/proceduralGeometry';

export const SHELF_VASE_GEOM = createLatheVaseGeometry(0.082, 0.106, 0.22, 24);
export const BUD_VASE_GEOM = createLatheVaseGeometry(0.019, 0.036, 0.115, 16);
export const PITCHER_VASE_GEOM = createLatheVaseGeometry(0.058, 0.076, 0.19, 20);
export const PORCELAIN_CUP_GEOM = createLatheVaseGeometry(0.04, 0.036, 0.062, 16);

const SAUCER_GEOM = new THREE.CylinderGeometry(0.062, 0.045, 0.012, 14);
const PASTRY_PLATE_GEOM = new THREE.CylinderGeometry(0.088, 0.07, 0.01, 16);
const BUD_WATER_GEOM = new THREE.CylinderGeometry(0.026, 0.024, 0.072, 10);

const WHITE_PORCELAIN_MAT = new THREE.MeshPhysicalMaterial({
  color: '#FFFDF9',
  roughness: 0.2,
  clearcoat: 0.55,
});

const GLASS_BUD_MAT = new THREE.MeshPhysicalMaterial({
  color: '#E5F4F9',
  roughness: 0.06,
  metalness: 0.08,
  clearcoat: 1,
  clearcoatRoughness: 0.05,
  transparent: true,
  opacity: 0.44,
  depthWrite: false,
});

const WATER_MAT = new THREE.MeshPhysicalMaterial({
  color: '#D6EEF6',
  roughness: 0.06,
  clearcoat: 0.9,
  transparent: true,
  opacity: 0.38,
  depthWrite: false,
});

export function CandleProp({ position, lit }: { position: [number, number, number]; lit: boolean }) {
  const flameRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!lit || !flameRef.current) return;
    const t = state.clock.elapsedTime;
    const flicker = 1 + Math.sin(t * 11.5 + position[0] * 5) * 0.09 + Math.cos(t * 17.3) * 0.05;
    flameRef.current.scale.set(0.75 * flicker, 1.35 * flicker, 0.75 * flicker);
  });

  return (
    <group position={position}>
      <mesh position={[0, 0.042, 0]}>
        <cylinderGeometry args={[0.03, 0.025, 0.084, 12]} />
        <meshPhysicalMaterial
          color="#FCE5C8"
          roughness={0.22}
          clearcoat={0.7}
          transparent
          opacity={0.55}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.024, 0.022, 0.056, 12]} />
        <meshStandardMaterial color="#FFF7E8" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.062, 0]}>
        <cylinderGeometry args={[0.0015, 0.0015, 0.012, 6]} />
        <meshStandardMaterial color="#2D221E" roughness={0.9} />
      </mesh>
      {lit && (
        <mesh ref={flameRef} position={[0, 0.076, 0]} scale={[0.75, 1.35, 0.75]}>
          <sphereGeometry args={[0.012, 8, 8]} />
          <meshStandardMaterial
            color="#FFF0A8"
            emissive="#FF9824"
            emissiveIntensity={3.6}
            roughness={0.15}
          />
        </mesh>
      )}
    </group>
  );
}

export function LatteCupProp({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh geometry={SAUCER_GEOM} material={WHITE_PORCELAIN_MAT} position={[0, 0.006, 0]} receiveShadow />
      <mesh geometry={PORCELAIN_CUP_GEOM} material={WHITE_PORCELAIN_MAT} position={[0, 0.01, 0]} />
      <mesh position={[0.041, 0.042, 0]} rotation={[0, 0, -Math.PI / 2]} material={WHITE_PORCELAIN_MAT}>
        <torusGeometry args={[0.016, 0.0042, 6, 12, Math.PI]} />
      </mesh>
      <mesh position={[0, 0.066, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.036, 16]} />
        <meshStandardMaterial color="#B67B4B" roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.067, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.014, 12]} />
        <meshStandardMaterial color="#FFF9F0" roughness={0.4} />
      </mesh>
    </group>
  );
}

/**
 * Lightweight crystal bud vase shell; its miniature flower stems/petals are batched
 * into a single InstancedShelfBlooms call at the ShopFurnitureLayer level.
 */
export function MiniVaseShell({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh geometry={BUD_VASE_GEOM} material={GLASS_BUD_MAT} />
      <mesh geometry={BUD_WATER_GEOM} material={WATER_MAT} position={[0, 0.042, 0]} />
    </group>
  );
}

export function CroissantProp({ position, rotationY = 0 }: { position: [number, number, number]; rotationY?: number }) {
  const segments = [
    { pos: [0, 0.026, 0], scale: [1.0, 0.82, 0.72], rotZ: 0 },
    { pos: [-0.032, 0.022, 0.01], scale: [0.8, 0.68, 0.58], rotZ: 0.25 },
    { pos: [0.032, 0.022, 0.01], scale: [0.8, 0.68, 0.58], rotZ: -0.25 },
    { pos: [-0.056, 0.016, 0.026], scale: [0.58, 0.5, 0.44], rotZ: 0.5 },
    { pos: [0.056, 0.016, 0.026], scale: [0.58, 0.5, 0.44], rotZ: -0.5 },
  ];
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh geometry={PASTRY_PLATE_GEOM} material={WHITE_PORCELAIN_MAT} position={[0, 0.005, 0]} />
      {segments.map((s, idx) => (
        <mesh
          key={idx}
          position={s.pos as [number, number, number]}
          rotation={[0, 0, s.rotZ]}
          scale={s.scale as [number, number, number]}
        >
          <sphereGeometry args={[0.028, 10, 8]} />
          <meshPhysicalMaterial
            color={idx === 0 ? '#D99B4E' : '#CC8B3E'}
            roughness={0.48}
            clearcoat={0.18}
            clearcoatRoughness={0.45}
          />
        </mesh>
      ))}
    </group>
  );
}

export function BerryCakeProp({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh geometry={PASTRY_PLATE_GEOM} material={WHITE_PORCELAIN_MAT} position={[0, 0.005, 0]} />
      <mesh position={[0, 0.024, 0]}>
        <cylinderGeometry args={[0.058, 0.058, 0.028, 16]} />
        <meshStandardMaterial color="#F5DEC3" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.048, 0]}>
        <cylinderGeometry args={[0.058, 0.058, 0.022, 16]} />
        <meshPhysicalMaterial color="#EDA8B4" roughness={0.42} sheen={0.5} sheenColor="#FFFFFF" />
      </mesh>
      <mesh position={[0, 0.065, 0]}>
        <sphereGeometry args={[0.016, 10, 8]} />
        <meshStandardMaterial color="#FFFDF9" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.078, 0]} scale={[0.85, 1.2, 0.85]}>
        <sphereGeometry args={[0.013, 8, 8]} />
        <meshPhysicalMaterial color="#D93B4E" roughness={0.32} clearcoat={0.35} />
      </mesh>
    </group>
  );
}
