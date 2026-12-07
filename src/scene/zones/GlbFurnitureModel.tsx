import { Component, Suspense, useEffect, useMemo, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { useGameConfigStore } from '../../stores/useGameConfigStore';

export const FREE_GLB_MODELS = {
  velvetSofa: '/models/glam-velvet-sofa.glb',
  sheenChair: '/models/sheen-chair.glb',
  chairDamask: '/models/chair-damask.glb',
  glassVaseFlowers: '/models/glass-vase-flowers.glb',
  hurricaneCandle: '/models/hurricane-candle.glb',
  pottedPlant: '/models/potted-plant.glb',
  artisanLamp: '/models/artisan-lamp.glb',
  decorLamp: '/models/decor/decor-lamp.glb',
  decorCupcake: '/models/decor/decor-cupcake.glb',
  cafeCake: '/models/cafe/cafe-cake.glb',
  cafeCupcake: '/models/cafe/cafe-cupcake.glb',
  cafeDonut: '/models/cafe/cafe-donut.glb',
  cafeDonutPink: '/models/cafe/cafe-donut-pink.glb',
  cafeVase: '/models/cafe/cafe-vase.glb',
  decorBookcase: '/models/decor/decor-bookcase.glb',
  decorChair: '/models/decor/decor-chair.glb',
  decorPlant: '/models/decor/decor-plant.glb',
  decorLamp2: '/models/decor/decor-lamp2.glb',
  decorRadio: '/models/decor/decor-radio.glb',
  decorBookOpen: '/models/decor/decor-book-open.glb',
  decorCrate: '/models/decor/decor-crate.glb',
  decorStool: '/models/decor/decor-stool.glb',
} as const;

interface GlbModelProps {
  url: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  targetHeight: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
  emissiveTint?: string;
  emissiveIntensity?: number;
  hideOnLow?: boolean;
}

class GlbErrorBoundary extends Component<
  { fallback?: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback?: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? null;
    }
    return this.props.children;
  }
}

function stripTransmissionForPerformance(
  mat: THREE.Material,
  emissiveTint?: string,
  emissiveIntensity = 0,
): THREE.Material {
  const cloned = mat.clone();
  if (cloned instanceof THREE.MeshPhysicalMaterial && cloned.transmission > 0) {
    cloned.transmission = 0;
    cloned.thickness = 0;
    cloned.transparent = true;
    cloned.opacity = Math.min(cloned.opacity || 0.44, 0.46);
    cloned.depthWrite = false;
    cloned.roughness = Math.min(cloned.roughness, 0.14);
    cloned.clearcoat = 1;
    cloned.clearcoatRoughness = 0.06;
  }
  if (
    emissiveTint &&
    emissiveIntensity > 0 &&
    (cloned instanceof THREE.MeshStandardMaterial || cloned instanceof THREE.MeshPhysicalMaterial)
  ) {
    if (cloned.transparent || cloned.opacity < 0.95) {
      cloned.emissive.set(emissiveTint);
      cloned.emissiveIntensity = emissiveIntensity;
    }
  }
  cloned.needsUpdate = true;
  return cloned;
}

function countGeometryTriangles(geom: THREE.BufferGeometry): number {
  if (geom.index) return geom.index.count / 3;
  const pos = geom.attributes.position;
  return pos ? pos.count / 3 : 0;
}

function NormalizedGlbInner({
  url,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  targetHeight,
  castShadow = true,
  receiveShadow = true,
  emissiveTint,
  emissiveIntensity = 0,
}: GlbModelProps) {
  const gltf = useGLTF(url);

  const { normalizedScene, scale, offset, clonedMaterials } = useMemo(() => {
    const root = gltf.scene.clone(true);
    root.updateMatrixWorld(true);
    const matsToDispose: THREE.Material[] = [];
    const lightsToRemove: THREE.Object3D[] = [];

    root.traverse((obj) => {
      if (obj instanceof THREE.Light) {
        lightsToRemove.push(obj);
        return;
      }
      if (!(obj instanceof THREE.Mesh)) return;
      obj.frustumCulled = true;
      const tris = countGeometryTriangles(obj.geometry);
      // Skip shadow pass on dense botanical submeshes to save mobile vertex budget
      obj.castShadow = castShadow && tris <= 5000;
      obj.receiveShadow = receiveShadow;

      if (Array.isArray(obj.material)) {
        const next = obj.material.map((m) =>
          stripTransmissionForPerformance(m, emissiveTint, emissiveIntensity),
        );
        matsToDispose.push(...next);
        obj.material = next;
      } else if (obj.material) {
        const next = stripTransmissionForPerformance(
          obj.material,
          emissiveTint,
          emissiveIntensity,
        );
        matsToDispose.push(next);
        obj.material = next;
      }
    });

    lightsToRemove.forEach((l) => l.parent?.remove(l));

    const box = new THREE.Box3();
    const meshBox = new THREE.Box3();
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.geometry) {
        if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
        if (obj.geometry.boundingBox) {
          meshBox.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
          box.union(meshBox);
        }
      }
    });
    if (box.isEmpty()) {
      box.setFromObject(root);
    }
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const safeH = Math.max(0.001, size.y);
    const computedScale = targetHeight / safeH;
    const minY = Number.isFinite(box.min.y) ? box.min.y : 0;

    return {
      normalizedScene: root,
      scale: computedScale,
      offset: [
        -center.x * computedScale,
        -minY * computedScale,
        -center.z * computedScale,
      ] as [number, number, number],
      clonedMaterials: matsToDispose,
    };
  }, [gltf.scene, targetHeight, castShadow, receiveShadow, emissiveTint, emissiveIntensity]);

  useEffect(() => {
    return () => {
      clonedMaterials.forEach((m) => m.dispose());
    };
  }, [clonedMaterials]);

  return (
    <group position={position} rotation={rotation}>
      <primitive object={normalizedScene} position={offset} scale={scale} />
    </group>
  );
}

/**
 * Loads an open-source `.glb` furniture/decor asset cleanly:
 * - Auto-centers X/Z and snaps bottom bounding box flush to local `y = 0`
 * - Strips KHR_lights_punctual lights & slow WebGL transmission passes
 * - Preserves frustum culling, skips shadows on dense submeshes, and disposes cloned materials
 */
export function GlbFurnitureModel({
  fallback = null,
  hideOnLow = false,
  ...props
}: GlbModelProps & { fallback?: ReactNode }) {
  const qualityPreset = useGameConfigStore((s) => s.qualityPreset);
  if (hideOnLow && qualityPreset === 'low') {
    return <>{fallback}</>;
  }
  return (
    <GlbErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <NormalizedGlbInner {...props} />
      </Suspense>
    </GlbErrorBoundary>
  );
}

let preloaded = false;
export function preloadFreeFurnitureModels() {
  if (preloaded || typeof window === 'undefined') return;
  preloaded = true;
  Object.values(FREE_GLB_MODELS).forEach((url) => {
    try {
      useGLTF.preload(url);
    } catch {
      // Ignore preload errors in non-WebGL test environments
    }
  });
}
