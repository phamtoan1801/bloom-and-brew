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
}

function InteractiveCat({
  name,
  toastMessage,
  position,
  rotationY,
  targetHeight = 0.36,
  tintHex,
}: CatInstanceProps) {
  const { scene, animations } = useGLTF(CAT_MODEL_URL);
  const showToast = useInteractionStore((s) => s.showToast);
  const groupRef = useRef<THREE.Group>(null);
  const purrPhaseRef = useRef(0);

  const { cloned, scale, yOffset } = useMemo(() => {
    const clone = SkeletonUtils.clone(scene);
    clone.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        if (tintHex && obj.material instanceof THREE.MeshStandardMaterial) {
          obj.material = obj.material.clone();
          obj.material.color.lerp(new THREE.Color(tintHex), 0.28);
        }
      }
    });

    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    box.getSize(size);
    const s = size.y > 0.001 ? targetHeight / size.y : 0.35;
    const minY = -box.min.y * s;
    return { cloned: clone, scale: s, yOffset: Number.isFinite(minY) ? minY : 0 };
  }, [scene, targetHeight, tintHex]);

  const { actions, names } = useAnimations(animations, groupRef);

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
    if (!groupRef.current) return;
    if (purrPhaseRef.current > 0) {
      purrPhaseRef.current = Math.max(0, purrPhaseRef.current - delta * 2.2);
    }
    const t = state.clock.elapsedTime;
    const bounce = Math.sin(purrPhaseRef.current * Math.PI * 3) * 0.032 * purrPhaseRef.current;
    groupRef.current.position.y = position[1] + yOffset + bounce;
    groupRef.current.rotation.y = rotationY + Math.sin(t * 1.1 + position[2]) * 0.14 + purrPhaseRef.current * 0.25;
    const breathe = 1 + Math.sin(t * 2.4 + position[0]) * 0.022;
    groupRef.current.scale.set(scale, scale * breathe, scale);
  });

  const handlePet = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    purrPhaseRef.current = 1;
    audioManager.playCatMeow();
    showToast(toastMessage);
  };

  return (
    <group
      ref={groupRef}
      name={`cat-${name}`}
      position={[position[0], position[1] + yOffset, position[2]]}
      rotation={[0, rotationY, 0]}
      scale={scale}
      onClick={handlePet}
    >
      <primitive object={cloned} />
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
    const blocked = floorItems.some((it) => Math.hypot(it.position[0] - cx, it.position[2] - cz) < 0.95);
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
          [-W * 0.16, L * 0.24],
          [0.0, L * 0.28],
          [-W * 0.26, 0.35],
          [W * 0.12, L * 0.16],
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
          [-W * 0.24, L * 0.22],
          [W * 0.18, L * 0.22],
          [-W * 0.12, 0.45],
          [0.0, L * 0.18],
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
        rotationY={0.45}
        targetHeight={0.36}
      />
      <InteractiveCat
        name="Latte"
        toastMessage="Meow~ Bé Latte đang sưởi nắng ở lầu 2 ☕"
        position={[latteX, FLOOR2_ELEVATION, latteZ]}
        rotationY={-0.65}
        targetHeight={0.34}
        tintHex="#F4C79C"
      />
    </group>
  );
}

useGLTF.preload(CAT_MODEL_URL);
