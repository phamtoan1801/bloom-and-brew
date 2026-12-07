import { useEffect, useMemo, useRef } from 'react';
import { useAnimations, useGLTF } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { SkeletonUtils } from 'three-stdlib';
import { getEffectiveShopDimensions } from '../../config/shopDimensions';
import { FLOOR2_ELEVATION } from '../../engine/spatialNavigation';
import { audioManager } from '../../services/audioManager';
import { useInteractionStore } from '../../stores/useInteractionStore';
import { useLayoutStore } from '../../stores/useLayoutStore';

const CAT_MODEL_URL = '/models/cat/toon-cat.glb';

interface CatInstanceProps {
  name: string;
  toastMessage: string;
  position: [number, number, number];
  rotationY: number;
  targetHeight?: number;
  tintHex?: string;
  cushionColor?: string;
}

function InteractiveCat({
  name,
  toastMessage,
  position,
  rotationY,
  targetHeight = 0.44,
  tintHex,
  cushionColor = '#F3CFD7',
}: CatInstanceProps) {
  const { scene, animations } = useGLTF(CAT_MODEL_URL);
  const showToast = useInteractionStore((s) => s.showToast);
  const catWrapRef = useRef<THREE.Group>(null);
  const purrPhaseRef = useRef(0);

  const { cloned, scale, offset } = useMemo(() => {
    const clone = SkeletonUtils.clone(scene);
    clone.updateMatrixWorld(true);

    const box = new THREE.Box3();
    const meshBox = new THREE.Box3();

    clone.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        obj.frustumCulled = false;

        if (tintHex && obj.material instanceof THREE.MeshStandardMaterial) {
          obj.material = obj.material.clone();
          obj.material.color.lerp(new THREE.Color(tintHex), 0.3);
        }

        if (obj.geometry) {
          if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
          if (obj.geometry.boundingBox) {
            meshBox.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
            box.union(meshBox);
          }
        }
      }
    });

    if (box.isEmpty()) {
      box.setFromObject(clone);
    }

    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const safeH = Math.max(0.01, size.y);
    const s = targetHeight / safeH;
    const minY = Number.isFinite(box.min.y) ? box.min.y : 0;

    return {
      cloned: clone,
      scale: s,
      offset: [-center.x * s, -minY * s, -center.z * s] as [number, number, number],
    };
  }, [scene, targetHeight, tintHex]);

  const { actions, names } = useAnimations(animations, catWrapRef);

  useEffect(() => {
    if (names.length > 0 && actions[names[0]]) {
      actions[names[0]]?.reset().fadeIn(0.3).play();
    }
    return () => {
      if (names.length > 0 && actions[names[0]]) {
        actions[names[0]]?.fadeOut(0.2);
      }
    };
  }, [actions, names]);

  useFrame((state, delta) => {
    if (!catWrapRef.current) return;
    if (purrPhaseRef.current > 0) {
      purrPhaseRef.current = Math.max(0, purrPhaseRef.current - delta * 2.0);
    }
    const t = state.clock.elapsedTime;
    const bounce = Math.sin(purrPhaseRef.current * Math.PI * 3) * 0.036 * purrPhaseRef.current;
    catWrapRef.current.position.y = 0.042 + bounce;
    catWrapRef.current.rotation.y = Math.sin(t * 1.1 + position[2]) * 0.16 + purrPhaseRef.current * 0.28;
    const breathe = 1 + Math.sin(t * 2.4 + position[0]) * 0.022;
    catWrapRef.current.scale.set(1, breathe, 1);
  });

  const handlePet = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    purrPhaseRef.current = 1;
    audioManager.playCatMeow();
    showToast(toastMessage);
  };

  return (
    <group name={`cat-${name}`} position={position} rotation={[0, rotationY, 0]} onClick={handlePet}>
      {/* Cozy Quilted Pastel Cushion + Porcelain Milk Bowl */}
      <mesh position={[0, 0.022, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.31, 0.34, 0.044, 20]} />
        <meshStandardMaterial color={cushionColor} roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.022, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.31, 0.015, 8, 22]} />
        <meshStandardMaterial color="#FDF6EE" roughness={0.82} />
      </mesh>
      <group position={[0.26, 0, 0.24]}>
        <mesh position={[0, 0.025, 0]}>
          <cylinderGeometry args={[0.07, 0.08, 0.05, 14]} />
          <meshPhysicalMaterial color="#FAF3EB" roughness={0.22} clearcoat={0.5} />
        </mesh>
        <mesh position={[0, 0.042, 0]}>
          <cylinderGeometry args={[0.056, 0.056, 0.01, 12]} />
          <meshStandardMaterial color="#FFF8EC" roughness={0.15} />
        </mesh>
      </group>

      {/* Centered & Grounded Animated Skinned Cat */}
      <group ref={catWrapRef} position={[0, 0.042, 0]}>
        <primitive object={cloned} position={offset} scale={scale} />
      </group>
    </group>
  );
}

function findSafeSpot(
  candidates: Array<[number, number]>,
  items: Array<{ position: [number, number, number]; floor?: 1 | 2 }>,
  floor: 1 | 2,
): [number, number] {
  const floorItems = items.filter((i) => (i.floor ?? 1) === floor);
  for (const [cx, cz] of candidates) {
    const blocked = floorItems.some((it) => Math.hypot(it.position[0] - cx, it.position[2] - cz) < 1.05);
    if (!blocked) return [cx, cz];
  }
  return candidates[0];
}

export function ShopPets() {
  const activeLayout = useLayoutStore((s) => s.activeLayout);
  const dims = useMemo(() => getEffectiveShopDimensions(activeLayout), [activeLayout]);
  const W = dims.width;
  const L = dims.length;

  const [mochiX, mochiZ] = useMemo(
    () =>
      findSafeSpot(
        [
          [-1.08, L * 0.14],
          [-W * 0.18, L * 0.22],
          [0.95, L * 0.22],
          [-W * 0.22, -L * 0.1],
        ],
        activeLayout.items,
        1,
      ),
    [W, L, activeLayout.items],
  );

  const [latteX, latteZ] = useMemo(
    () =>
      findSafeSpot(
        [
          [-0.95, 0.55],
          [-W * 0.22, L * 0.22],
          [0.65, 0.65],
          [0.0, L * 0.2],
        ],
        activeLayout.items,
        2,
      ),
    [W, L, activeLayout.items],
  );

  return (
    <group>
      <InteractiveCat
        name="Mochi"
        toastMessage="Meow~ Bé Mochi đang phụ trông quầy hoa cùng bạn 🌸"
        position={[mochiX, 0, mochiZ]}
        rotationY={0.55}
        targetHeight={0.44}
        cushionColor="#F3CFD7"
      />
      <InteractiveCat
        name="Latte"
        toastMessage="Meow~ Bé Latte đang sưởi nắng ở lầu 2 ☕"
        position={[latteX, FLOOR2_ELEVATION, latteZ]}
        rotationY={-0.6}
        targetHeight={0.42}
        tintHex="#F4C79C"
        cushionColor="#DCE8DD"
      />
    </group>
  );
}

useGLTF.preload(CAT_MODEL_URL);
