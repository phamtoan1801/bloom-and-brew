import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { RoundedBox, Text, useGLTF, useTexture } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { LIGHTING_PRESETS } from '../../config/lightingPresets';
import { getEffectiveShopDimensions } from '../../config/shopDimensions';
import {
  getAwningStripeTexture,
  getCobblestoneTexture,
  getPlasterRoughnessTexture,
  getRoofShingleTexture,
} from '../../engine/proceduralTextures';
import { useGameConfigStore } from '../../stores/useGameConfigStore';
import { useLayoutStore } from '../../stores/useLayoutStore';
import { useNavigationStore } from '../../stores/useNavigationStore';
import { useSceneStore } from '../../stores/useSceneStore';

function PassingCarGlb({
  url,
  laneZ,
  direction,
  speed,
  offset,
  targetLength = 3.25,
  lightsOn,
  reducedMotion,
}: {
  url: string;
  laneZ: number;
  direction: 1 | -1;
  speed: number;
  offset: number;
  targetLength?: number;
  lightsOn: boolean;
  reducedMotion: boolean;
}) {
  const { scene } = useGLTF(url);
  const groupRef = useRef<THREE.Group>(null);

  const { cloned, scaleFactor, yOffset, rotOffsetY } = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = false;
        obj.receiveShadow = false;
      }
    });
    const box = new THREE.Box3().setFromObject(copy);
    const size = new THREE.Vector3();
    box.getSize(size);
    const isZForward = size.z >= size.x;
    const rawLen = Math.max(0.01, isZForward ? size.z : size.x);
    const s = targetLength / rawLen;
    const baseRotY = isZForward ? (direction === 1 ? Math.PI / 2 : -Math.PI / 2) : direction === 1 ? 0 : Math.PI;
    return {
      cloned: copy,
      scaleFactor: s,
      yOffset: -box.min.y * s,
      rotOffsetY: baseRotY,
    };
  }, [scene, targetLength, direction]);

  useFrame((state) => {
    if (!groupRef.current) return;
    if (reducedMotion) {
      groupRef.current.position.x = offset * direction;
      return;
    }
    const span = 120;
    const travel = (state.clock.elapsedTime * speed + offset + span) % (span * 2);
    groupRef.current.position.x = direction === 1 ? -span + travel : span - travel;
  });

  return (
    <group ref={groupRef} position={[offset * direction, 0, laneZ]}>
      <primitive
        object={cloned}
        position={[0, yOffset, 0]}
        rotation={[0, rotOffsetY, 0]}
        scale={[scaleFactor, scaleFactor, scaleFactor]}
      />
      {[-0.42, 0.42].map((zH, i) => (
        <mesh key={i} position={[direction * (targetLength * 0.48), 0.52, zH]}>
          <sphereGeometry args={[0.075, 8, 8]} />
          <meshStandardMaterial
            color="#FFF7D6"
            emissive="#FFD17A"
            emissiveIntensity={lightsOn ? 2.6 : 0.2}
          />
        </mesh>
      ))}
    </group>
  );
}

function DistantCitySkyline({ timeOfDay }: { timeOfDay: 'morning' | 'afternoon' | 'evening' }) {
  const towersRef = useRef<THREE.InstancedMesh>(null);
  const glowRef = useRef<THREE.InstancedMesh>(null);

  const towers = useMemo(() => {
    const list: Array<{ x: number; z: number; w: number; h: number; d: number; color: string }> = [];
    const paletteDay = ['#CFD8E3', '#D9D5DC', '#C7D3DC', '#DFD9D2', '#C5CED9'];
    const paletteEve = ['#2A3147', '#252B3E', '#30374F', '#22283A', '#353C56'];
    const count = 68;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const radius = 52 + ((i * 19) % 24);
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius + 6;
      const w = 4.2 + ((i * 7) % 5);
      const d = 4.2 + ((i * 11) % 5);
      const h = 11 + ((i * 17) % 22);
      const pal = timeOfDay === 'evening' ? paletteEve : paletteDay;
      list.push({ x, z, w, h, d, color: pal[i % pal.length] });
    }
    return list;
  }, [timeOfDay]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    towers.forEach((t, idx) => {
      dummy.position.set(t.x, t.h / 2 - 0.5, t.z);
      dummy.rotation.set(0, Math.atan2(-t.x, -t.z), 0);
      dummy.scale.set(t.w, t.h, t.d);
      dummy.updateMatrix();
      towersRef.current?.setMatrixAt(idx, dummy.matrix);
      towersRef.current?.setColorAt(idx, color.set(t.color));

      dummy.position.set(t.x, t.h * 0.55 - 0.5, t.z);
      dummy.scale.set(t.w * 0.72, t.h * 0.65, t.d * 1.02);
      dummy.updateMatrix();
      glowRef.current?.setMatrixAt(idx, dummy.matrix);
    });
    for (const m of [towersRef.current, glowRef.current]) {
      if (!m) continue;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
    }
  }, [towers]);

  return (
    <group name="DistantCitySkyline">
      <instancedMesh ref={towersRef} args={[undefined, undefined, towers.length]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={glowRef} args={[undefined, undefined, towers.length]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color={timeOfDay === 'evening' ? '#FFE2A8' : '#E7EEF6'}
          emissive={timeOfDay === 'evening' ? '#FFB85C' : '#000000'}
          emissiveIntensity={timeOfDay === 'evening' ? 0.28 : 0}
          roughness={0.85}
        />
      </instancedMesh>
    </group>
  );
}

const STOREFRONT_TEXTURE_URLS = [
  '/images/storefronts/bookshop-interior.jpg',
  '/images/storefronts/boulangerie-interior.jpg',
  '/images/storefronts/atelier-interior.jpg',
  '/images/storefronts/tea-ceramics-interior.jpg',
  '/images/storefronts/vinyl-interior.jpg',
  '/images/storefronts/photo-studio-interior.jpg',
] as const;

const GLASS_PANE_MAT = new THREE.MeshPhysicalMaterial({
  color: '#E9F5FB',
  roughness: 0.08,
  metalness: 0.05,
  clearcoat: 1,
  clearcoatRoughness: 0.06,
  transparent: true,
  opacity: 0.24,
  depthWrite: false,
});

function ParallaxShopWindow({
  texture,
  width,
  height,
  nightFactor,
}: {
  texture: THREE.Texture;
  width: number;
  height: number;
  nightFactor: number;
}) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: texture },
          uNightFactor: { value: nightFactor },
        },
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vLocalViewDir;
          void main() {
            vUv = uv;
            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            vec3 worldView = worldPos.xyz - cameraPosition;
            vLocalViewDir = normalize(transpose(mat3(modelMatrix)) * worldView + vec3(0.0, 0.0, 1e-4));
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `,
        fragmentShader: `
          uniform sampler2D uMap;
          uniform float uNightFactor;
          varying vec2 vUv;
          varying vec3 vLocalViewDir;
          void main() {
            float denom = max(abs(vLocalViewDir.z), 0.22);
            vec2 parallaxOffset = clamp((vLocalViewDir.xy / denom) * 0.14, vec2(-0.18), vec2(0.18));
            vec2 pUv = clamp(vUv + parallaxOffset, vec2(0.03), vec2(0.97));
            vec3 texCol = texture2D(uMap, pUv).rgb;
            vec2 centered = vUv - 0.5;
            float vignette = 1.0 - dot(centered, centered) * 0.42;
            vec3 dayCol = texCol * (0.9 + 0.1 * vignette);
            vec3 nightCol = texCol * vec3(1.12, 0.96, 0.78) * (0.72 + 0.28 * vignette);
            vec3 col = mix(dayCol, nightCol, uNightFactor);
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    [texture],
  );

  useEffect(() => {
    material.uniforms.uNightFactor.value = nightFactor;
  }, [material, nightFactor]);

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  return (
    <mesh material={material}>
      <planeGeometry args={[width, height]} />
    </mesh>
  );
}

class CityAssetErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

function KenneyCityProp({
  url,
  position,
  rotationY = 0,
  targetHeight,
}: {
  url: string;
  position: [number, number, number];
  rotationY?: number;
  targetHeight: number;
}) {
  const { scene } = useGLTF(url);
  const { cloned, scale, yOffset } = useMemo(() => {
    const copy = scene.clone(true);
    copy.updateMatrixWorld(true);
    copy.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = false;
        obj.receiveShadow = true;
      }
    });
    const box = new THREE.Box3().setFromObject(copy);
    const size = new THREE.Vector3();
    box.getSize(size);
    const s = size.y > 0.01 ? targetHeight / size.y : 1;
    return { cloned: copy, scale: s, yOffset: -box.min.y * s };
  }, [scene, targetHeight]);

  return (
    <group position={[position[0], position[1] + yOffset, position[2]]} rotation={[0, rotationY, 0]}>
      <primitive object={cloned} scale={scale} />
    </group>
  );
}

function KenneyCityAccentLayer({
  farRowZ,
  farSidewalkZ,
}: {
  farRowZ: number;
  farSidewalkZ: number;
}) {
  const buildings = useMemo(
    () => [
      { url: '/models/city/building-small-a.glb', pos: [-34, 0, -0.5] as [number, number, number], rotY: 0, h: 7.4 },
      { url: '/models/city/building-small-b.glb', pos: [-45, 0, -0.5] as [number, number, number], rotY: 0, h: 8.2 },
      { url: '/models/city/building-small-c.glb', pos: [-57, 0, -0.5] as [number, number, number], rotY: 0, h: 8.8 },
      { url: '/models/city/building-small-d.glb', pos: [-70, 0, -0.5] as [number, number, number], rotY: 0, h: 7.6 },
      { url: '/models/city/building-small-b.glb', pos: [34, 0, -0.5] as [number, number, number], rotY: 0, h: 7.8 },
      { url: '/models/city/building-small-c.glb', pos: [45, 0, -0.5] as [number, number, number], rotY: 0, h: 8.6 },
      { url: '/models/city/building-small-d.glb', pos: [57, 0, -0.5] as [number, number, number], rotY: 0, h: 7.4 },
      { url: '/models/city/building-small-a.glb', pos: [70, 0, -0.5] as [number, number, number], rotY: 0, h: 8.1 },
      { url: '/models/city/building-small-c.glb', pos: [-34, 0, farRowZ] as [number, number, number], rotY: Math.PI, h: 8.0 },
      { url: '/models/city/building-small-d.glb', pos: [-46, 0, farRowZ] as [number, number, number], rotY: Math.PI, h: 7.5 },
      { url: '/models/city/building-small-a.glb', pos: [-58, 0, farRowZ] as [number, number, number], rotY: Math.PI, h: 8.3 },
      { url: '/models/city/building-small-d.glb', pos: [34, 0, farRowZ] as [number, number, number], rotY: Math.PI, h: 7.6 },
      { url: '/models/city/building-small-a.glb', pos: [46, 0, farRowZ] as [number, number, number], rotY: Math.PI, h: 8.4 },
      { url: '/models/city/building-small-b.glb', pos: [58, 0, farRowZ] as [number, number, number], rotY: Math.PI, h: 7.9 },
    ],
    [farRowZ],
  );

  const trees = useMemo(
    () => [
      { url: '/models/city/grass-trees-tall.glb', pos: [-39, 0, 7.2] as [number, number, number], h: 4.8 },
      { url: '/models/city/grass-trees.glb', pos: [-51, 0, 7.2] as [number, number, number], h: 4.1 },
      { url: '/models/city/grass-trees-tall.glb', pos: [-64, 0, 7.2] as [number, number, number], h: 5.0 },
      { url: '/models/city/grass-trees.glb', pos: [39, 0, 7.2] as [number, number, number], h: 4.2 },
      { url: '/models/city/grass-trees-tall.glb', pos: [51, 0, 7.2] as [number, number, number], h: 4.9 },
      { url: '/models/city/grass-trees.glb', pos: [64, 0, 7.2] as [number, number, number], h: 4.3 },
    ],
    [],
  );

  return (
    <CityAssetErrorBoundary>
      <Suspense fallback={null}>
        <group name="KenneyCityAccentLayer">
          {buildings.map((b, i) => (
            <KenneyCityProp key={`kc-b-${i}`} url={b.url} position={b.pos} rotationY={b.rotY} targetHeight={b.h} />
          ))}
          {trees.map((t, i) => (
            <KenneyCityProp key={`kc-t-${i}`} url={t.url} position={t.pos} targetHeight={t.h} />
          ))}
          <KenneyCityProp
            url="/models/city/pavement-fountain.glb"
            position={[2.8, 0, farSidewalkZ - 1.3]}
            targetHeight={2.1}
          />
        </group>
      </Suspense>
    </CityAssetErrorBoundary>
  );
}

interface NeighborSpec {
  id: string;
  x: number;
  z: number;
  rotY: number;
  width: number;
  depth: number;
  height: number;
  wallColor: string;
  trimColor: string;
  roofColor: string;
  awningA: string;
  awningB: string;
  label: string;
  texIndex: number;
  hasBalcony: boolean;
}

function StorefrontBuildingsLayer({
  buildings,
  plasterRough,
  shingleTex,
  lampsOn,
  timeOfDay,
}: {
  buildings: NeighborSpec[];
  plasterRough: THREE.DataTexture;
  shingleTex: THREE.DataTexture;
  lampsOn: boolean;
  timeOfDay: 'morning' | 'afternoon' | 'evening';
}) {
  const textures = useTexture([...STOREFRONT_TEXTURE_URLS]);

  useEffect(() => {
    textures.forEach((tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
    });
  }, [textures]);

  const neutralAwningTex = useMemo(() => getAwningStripeTexture('#FFFFFF', '#98908A', 8), []);
  const winFrameRef = useRef<THREE.InstancedMesh>(null);
  const winPaneRef = useRef<THREE.InstancedMesh>(null);
  const winShutterRef = useRef<THREE.InstancedMesh>(null);
  const winPlanterRef = useRef<THREE.InstancedMesh>(null);
  const winBloomRef = useRef<THREE.InstancedMesh>(null);

  const wallRef = useRef<THREE.InstancedMesh>(null);
  const trimRef = useRef<THREE.InstancedMesh>(null);
  const roofBoxRef = useRef<THREE.InstancedMesh>(null);
  const roofConeRef = useRef<THREE.InstancedMesh>(null);
  const shopWinFrameRef = useRef<THREE.InstancedMesh>(null);
  const shopWinGlassRef = useRef<THREE.InstancedMesh>(null);
  const shopMullionRef = useRef<THREE.InstancedMesh>(null);
  const awningRef = useRef<THREE.InstancedMesh>(null);
  const signBoxRef = useRef<THREE.InstancedMesh>(null);
  const balRailRef = useRef<THREE.InstancedMesh>(null);
  const balPostRef = useRef<THREE.InstancedMesh>(null);

  const upperWindowCount = buildings.length * 2;
  const shutterCount = buildings.length * 4;
  const balconyCount = buildings.filter((b) => b.hasBalcony).length;

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    let wIdx = 0;
    let sIdx = 0;
    let tIdx = 0;
    let balRailIdx = 0;
    let balPostIdx = 0;

    buildings.forEach((b, bIdx) => {
      const halfD = b.depth / 2;
      const cos = Math.cos(b.rotY);
      const sin = Math.sin(b.rotY);
      const winW = Math.min(3.6, b.width * 0.48);
      const toWorld = (lx: number, ly: number, lz: number): [number, number, number] => [
        b.x + lx * cos + lz * sin,
        ly,
        b.z - lx * sin + lz * cos,
      ];

      // Main wall shell
      dummy.position.set(b.x, b.height / 2, b.z);
      dummy.rotation.set(0, b.rotY, 0);
      dummy.scale.set(b.width, b.height, b.depth);
      dummy.updateMatrix();
      wallRef.current?.setMatrixAt(bIdx, dummy.matrix);
      wallRef.current?.setColorAt(bIdx, color.set(b.wallColor));

      // Trim slabs: plinth, belt cornice, and optional balcony deck
      dummy.position.set(...toWorld(0, 0.25, halfD + 0.04));
      dummy.scale.set(b.width + 0.16, 0.5, 0.1);
      dummy.updateMatrix();
      trimRef.current?.setMatrixAt(tIdx, dummy.matrix);
      trimRef.current?.setColorAt(tIdx++, color.set(b.trimColor));

      dummy.position.set(...toWorld(0, 3.55, halfD + 0.06));
      dummy.scale.set(b.width + 0.22, 0.16, 0.12);
      dummy.updateMatrix();
      trimRef.current?.setMatrixAt(tIdx, dummy.matrix);
      trimRef.current?.setColorAt(tIdx++, color.set(b.trimColor));

      if (b.hasBalcony) {
        const balSpan = Math.max(2.6, b.width * 0.66);
        const balHalf = balSpan / 2;
        dummy.position.set(...toWorld(0, 4.35, halfD + 0.36));
        dummy.scale.set(balSpan, 0.08, 0.7);
        dummy.updateMatrix();
        trimRef.current?.setMatrixAt(tIdx, dummy.matrix);
        trimRef.current?.setColorAt(tIdx++, color.set(b.trimColor));

        // Front & side iron rails
        dummy.position.set(...toWorld(0, 4.77, halfD + 0.68));
        dummy.scale.set(balSpan, 0.05, 0.05);
        dummy.updateMatrix();
        balRailRef.current?.setMatrixAt(balRailIdx++, dummy.matrix);

        for (const xSide of [-balHalf + 0.04, balHalf - 0.04]) {
          dummy.position.set(...toWorld(xSide, 4.77, halfD + 0.36));
          dummy.scale.set(0.05, 0.05, 0.68);
          dummy.updateMatrix();
          balRailRef.current?.setMatrixAt(balRailIdx++, dummy.matrix);
        }

        // 5 vertical balustrade posts aligned with widened Juliet balcony
        for (const frac of [-0.94, -0.47, 0, 0.47, 0.94]) {
          dummy.position.set(...toWorld(frac * balHalf, 4.56, halfD + 0.68));
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          balPostRef.current?.setMatrixAt(balPostIdx++, dummy.matrix);
        }
      }

      // Mansard roof box & pitched cone
      dummy.position.set(b.x, b.height + 0.25, b.z);
      dummy.rotation.set(0, b.rotY, 0);
      dummy.scale.set(b.width + 0.36, 0.5, b.depth + 0.36);
      dummy.updateMatrix();
      roofBoxRef.current?.setMatrixAt(bIdx, dummy.matrix);
      roofBoxRef.current?.setColorAt(bIdx, color.set(b.roofColor));

      dummy.position.set(b.x, b.height + 0.85, b.z);
      dummy.rotation.set(0, b.rotY + Math.PI / 4, 0);
      dummy.scale.set(b.width * 0.62, 1.1, b.width * 0.62);
      dummy.updateMatrix();
      roofConeRef.current?.setMatrixAt(bIdx, dummy.matrix);
      roofConeRef.current?.setColorAt(bIdx, color.set(b.roofColor));

      // Recessed ground shopfront frame, glass pane, center mullion, awning & signboard
      dummy.rotation.set(0, b.rotY, 0);
      dummy.position.set(...toWorld(0, 1.62, halfD + 0.02));
      dummy.scale.set(winW + 0.32, 2.38, 0.08);
      dummy.updateMatrix();
      shopWinFrameRef.current?.setMatrixAt(bIdx, dummy.matrix);

      dummy.position.set(...toWorld(0, 1.62, halfD + 0.09));
      dummy.scale.set(winW, 2.12, 1);
      dummy.updateMatrix();
      shopWinGlassRef.current?.setMatrixAt(bIdx, dummy.matrix);

      dummy.position.set(...toWorld(0, 1.62, halfD + 0.095));
      dummy.scale.set(0.05, 2.14, 0.03);
      dummy.updateMatrix();
      shopMullionRef.current?.setMatrixAt(bIdx, dummy.matrix);

      dummy.position.set(...toWorld(0, 3.08, halfD + 0.55));
      dummy.rotation.set(0.26, b.rotY, 0);
      dummy.scale.set(b.width * 0.72, 0.06, 1.15);
      dummy.updateMatrix();
      awningRef.current?.setMatrixAt(bIdx, dummy.matrix);
      awningRef.current?.setColorAt(bIdx, color.set(b.awningB));

      dummy.position.set(...toWorld(0, 3.76, halfD + 0.12));
      dummy.rotation.set(0, b.rotY, 0);
      dummy.scale.set(b.width * 0.56, 0.36, 0.06);
      dummy.updateMatrix();
      signBoxRef.current?.setMatrixAt(bIdx, dummy.matrix);

      [-b.width * 0.26, b.width * 0.26].forEach((lx, localI) => {
        const lz = halfD + 0.02;
        const wx = b.x + lx * cos + lz * sin;
        const wz = b.z - lx * sin + lz * cos;
        const wy = 5.05;

        // Frame
        dummy.position.set(wx + sin * 0.01, wy, wz + cos * 0.01);
        dummy.rotation.set(0, b.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        winFrameRef.current?.setMatrixAt(wIdx, dummy.matrix);

        // Glowing glass pane
        dummy.position.set(wx + sin * 0.035, wy, wz + cos * 0.035);
        dummy.updateMatrix();
        winPaneRef.current?.setMatrixAt(wIdx, dummy.matrix);

        // Planter box
        dummy.position.set(wx + sin * 0.14, wy - 0.82, wz + cos * 0.14);
        dummy.updateMatrix();
        winPlanterRef.current?.setMatrixAt(wIdx, dummy.matrix);

        // Planter foliage
        dummy.position.set(wx + sin * 0.14, wy - 0.68, wz + cos * 0.14);
        dummy.updateMatrix();
        winBloomRef.current?.setMatrixAt(wIdx, dummy.matrix);
        color.set(localI === 0 ? '#E88B9C' : '#7BA675');
        winBloomRef.current?.setColorAt(wIdx, color);
        wIdx++;

        // Left & right shutters
        [-0.76, 0.76].forEach((sx) => {
          const slx = lx + sx;
          const slz = halfD + 0.05;
          dummy.position.set(b.x + slx * cos + slz * sin, wy, b.z - slx * sin + slz * cos);
          dummy.rotation.set(0, b.rotY, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          winShutterRef.current?.setMatrixAt(sIdx, dummy.matrix);
          color.set(b.awningB);
          winShutterRef.current?.setColorAt(sIdx, color);
          sIdx++;
        });
      });
    });

    for (const m of [
      winFrameRef.current,
      winPaneRef.current,
      winShutterRef.current,
      winPlanterRef.current,
      winBloomRef.current,
      wallRef.current,
      trimRef.current,
      roofBoxRef.current,
      roofConeRef.current,
      shopWinFrameRef.current,
      shopWinGlassRef.current,
      shopMullionRef.current,
      awningRef.current,
      signBoxRef.current,
      balRailRef.current,
      balPostRef.current,
    ]) {
      if (!m) continue;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
    }
  }, [buildings]);

  const nightFactor = timeOfDay === 'evening' ? 1.0 : timeOfDay === 'afternoon' ? 0.38 : 0.0;

  return (
    <group name="StorefrontBuildings">
      {buildings.map((b) => {
        const interiorTex = textures[b.texIndex];
        const halfD = b.depth / 2;
        const winW = Math.min(3.6, b.width * 0.48);

        return (
          <group key={b.id} position={[b.x, 0, b.z]} rotation={[0, b.rotY, 0]}>
            <group position={[0, 1.62, halfD + 0.064]}>
              <ParallaxShopWindow
                texture={interiorTex}
                width={winW}
                height={2.12}
                nightFactor={nightFactor}
              />
            </group>
            <Text position={[0, 3.76, halfD + 0.16]} fontSize={0.2} color="#3E2920" anchorX="center" anchorY="middle">
              {b.label}
            </Text>
          </group>
        );
      })}

      {/* Batched neighbor architecture (reduces ~130 meshes to 11 draw calls) */}
      <instancedMesh ref={wallRef} args={[undefined, undefined, buildings.length]} receiveShadow frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#ffffff" roughnessMap={plasterRough} roughness={0.86} />
      </instancedMesh>
      <instancedMesh ref={trimRef} args={[undefined, undefined, buildings.length * 2 + balconyCount]} receiveShadow frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={roofBoxRef} args={[undefined, undefined, buildings.length]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.76} />
      </instancedMesh>
      <instancedMesh ref={roofConeRef} args={[undefined, undefined, buildings.length]} frustumCulled={false}>
        <coneGeometry args={[1, 1, 4]} />
        <meshStandardMaterial map={shingleTex} color="#ffffff" roughness={0.78} />
      </instancedMesh>
      <instancedMesh ref={shopWinFrameRef} args={[undefined, undefined, buildings.length]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#3E2E26" roughness={0.62} />
      </instancedMesh>
      <instancedMesh ref={shopWinGlassRef} args={[undefined, undefined, buildings.length]} material={GLASS_PANE_MAT} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
      </instancedMesh>
      <instancedMesh ref={shopMullionRef} args={[undefined, undefined, buildings.length]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#3E2E26" roughness={0.55} />
      </instancedMesh>
      <instancedMesh ref={awningRef} args={[undefined, undefined, buildings.length]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial map={neutralAwningTex} color="#ffffff" roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={signBoxRef} args={[undefined, undefined, buildings.length]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color="#FAF3E8"
          emissive="#FFF1D6"
          emissiveIntensity={lampsOn ? 0.24 : 0}
          roughness={0.78}
        />
      </instancedMesh>
      {balconyCount > 0 && (
        <>
          <instancedMesh ref={balRailRef} args={[undefined, undefined, balconyCount * 3]} frustumCulled={false}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#342B28" metalness={0.65} roughness={0.35} />
          </instancedMesh>
          <instancedMesh ref={balPostRef} args={[undefined, undefined, balconyCount * 5]} frustumCulled={false}>
            <cylinderGeometry args={[0.018, 0.018, 0.42, 6]} />
            <meshStandardMaterial color="#342B28" metalness={0.65} roughness={0.35} />
          </instancedMesh>
        </>
      )}

      {/* Instanced Upper Floor Windows, Shutters & Flower Planters (5 draw calls for all 6 buildings!) */}
      <instancedMesh ref={winFrameRef} args={[undefined, undefined, upperWindowCount]} frustumCulled={false}>
        <boxGeometry args={[1.28, 1.56, 0.04]} />
        <meshStandardMaterial color="#3E2E26" roughness={0.62} />
      </instancedMesh>
      <instancedMesh ref={winPaneRef} args={[undefined, undefined, upperWindowCount]} frustumCulled={false}>
        <planeGeometry args={[1.12, 1.4]} />
        <meshStandardMaterial
          color="#FFE9C2"
          emissive="#FFB65C"
          emissiveIntensity={lampsOn ? 0.52 : 0.08}
          roughness={0.35}
        />
      </instancedMesh>
      <instancedMesh ref={winShutterRef} args={[undefined, undefined, shutterCount]} frustumCulled={false}>
        <boxGeometry args={[0.24, 1.48, 0.04]} />
        <meshStandardMaterial roughness={0.78} />
      </instancedMesh>
      <instancedMesh ref={winPlanterRef} args={[undefined, undefined, upperWindowCount]} frustumCulled={false}>
        <boxGeometry args={[1.18, 0.16, 0.2]} />
        <meshStandardMaterial color="#C88B68" roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={winBloomRef} args={[undefined, undefined, upperWindowCount]} frustumCulled={false}>
        <boxGeometry args={[1.05, 0.16, 0.16]} />
        <meshStandardMaterial roughness={0.85} />
      </instancedMesh>
    </group>
  );
}

/**
 * Widened 360-degree Boutique Boulevard & Neighborhood:
 * - Wide cobblestone sidewalks with granite curbs & bollards
 * - 8.2m broad avenue with instanced road dashes & zebra crosswalk
 * - 6 multi-story European/Dalat neighbor shops with recessed 2D detailed interior windows
 * - Multi-layered instanced cherry/jacaranda/sage street trees & ornate streetlamps
 * - Upgraded pastel vintage Coffee Van with headlights & luggage rack
 */
export function StreetNeighborhood() {
  const timeOfDay = useSceneStore((s) => s.timeOfDay);
  const activeLayout = useLayoutStore((s) => s.activeLayout);
  const reducedMotion = useGameConfigStore((s) => s.reducedMotion);
  const currentZone = useNavigationStore((s) => s.currentZone);
  const navMode = useNavigationStore((s) => s.mode);

  const isDeepIndoor =
    navMode !== 'overview' &&
    (currentZone === 'floor1' || currentZone === 'stairs' || currentZone === 'floor2');

  const lighting = LIGHTING_PRESETS[timeOfDay];
  const dims = useMemo(() => getEffectiveShopDimensions(activeLayout), [activeLayout]);
  const { width: W, length: L } = dims;

  const plasterRough = useMemo(() => getPlasterRoughnessTexture(), []);
  const cobbleTex = useMemo(() => getCobblestoneTexture(), []);
  const shingleTex = useMemo(() => getRoofShingleTexture(), []);

  // Widened boulevard geometry coordinates
  const nearSidewalkZ = L / 2 + 2.2;
  const roadZ = L / 2 + 8.5;
  const farSidewalkZ = L / 2 + 15.0;
  const farRowZ = L / 2 + 19.8;

  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const crownPinkRef = useRef<THREE.InstancedMesh>(null);
  const crownGreenRef = useRef<THREE.InstancedMesh>(null);
  const lampPoleRef = useRef<THREE.InstancedMesh>(null);
  const lampGlobeRef = useRef<THREE.InstancedMesh>(null);
  const roadMarkRef = useRef<THREE.InstancedMesh>(null);
  const bollardRef = useRef<THREE.InstancedMesh>(null);

  const buildings = useMemo<NeighborSpec[]>(
    () => [
      {
        id: 'left_bookshop',
        x: -W / 2 - 4.8,
        z: 0,
        rotY: 0,
        width: 8.4,
        depth: L + 0.6,
        height: 6.9,
        wallColor: '#EBD6B9',
        trimColor: '#D8C3A8',
        roofColor: '#8E5643',
        awningA: '#FAF3EB',
        awningB: '#5D7E67',
        label: 'TIỆM SÁCH MÙA THU',
        texIndex: 0,
        hasBalcony: true,
      },
      {
        id: 'right_bakery',
        x: W / 2 + 4.8,
        z: 0,
        rotY: 0,
        width: 8.4,
        depth: L + 0.6,
        height: 7.3,
        wallColor: '#F2E4DA',
        trimColor: '#DFCFC2',
        roofColor: '#7B564C',
        awningA: '#FAF3EB',
        awningB: '#C87D55',
        label: 'BOULANGERIE PHÁP',
        texIndex: 1,
        hasBalcony: true,
      },
      {
        id: 'opp_atelier',
        x: -13.5,
        z: farRowZ,
        rotY: Math.PI,
        width: 8.2,
        depth: 5.0,
        height: 7.1,
        wallColor: '#E8D5C4',
        trimColor: '#D5C0AD',
        roofColor: '#8B5E4B',
        awningA: '#FAF3EB',
        awningB: '#A76D59',
        label: 'ATELIER TRANH',
        texIndex: 2,
        hasBalcony: false,
      },
      {
        id: 'opp_tea',
        x: -4.5,
        z: farRowZ,
        rotY: Math.PI,
        width: 8.2,
        depth: 5.0,
        height: 6.7,
        wallColor: '#F3DFDA',
        trimColor: '#E0CBC5',
        roofColor: '#9E615B',
        awningA: '#FAF3EB',
        awningB: '#B87872',
        label: 'TRÀ & GỐM SỨ',
        texIndex: 3,
        hasBalcony: true,
      },
      {
        id: 'opp_vinyl',
        x: 4.5,
        z: farRowZ,
        rotY: Math.PI,
        width: 8.2,
        depth: 5.0,
        height: 7.4,
        wallColor: '#DFEAE0',
        trimColor: '#CBD8CD',
        roofColor: '#5F7765',
        awningA: '#FAF3EB',
        awningB: '#5F7765',
        label: 'TIỆM ĐĨA THAN',
        texIndex: 4,
        hasBalcony: false,
      },
      {
        id: 'opp_photo',
        x: 13.5,
        z: farRowZ,
        rotY: Math.PI,
        width: 8.2,
        depth: 5.0,
        height: 6.9,
        wallColor: '#F1E6D2',
        trimColor: '#DFD2BC',
        roofColor: '#8E6A4C',
        awningA: '#FAF3EB',
        awningB: '#9E7B5B',
        label: 'STUDIO CHỤP ẢNH',
        texIndex: 5,
        hasBalcony: true,
      },
      {
        id: 'left_outer_patisserie',
        x: -W / 2 - 13.8,
        z: 0,
        rotY: 0,
        width: 8.4,
        depth: L + 0.6,
        height: 7.2,
        wallColor: '#F3E5D8',
        trimColor: '#DFCDBE',
        roofColor: '#7C5748',
        awningA: '#FAF3EB',
        awningB: '#8F6A52',
        label: 'TIỆM BÁNH NGỌT',
        texIndex: 1,
        hasBalcony: false,
      },
      {
        id: 'right_outer_florist_gallery',
        x: W / 2 + 13.8,
        z: 0,
        rotY: 0,
        width: 8.4,
        depth: L + 0.6,
        height: 6.8,
        wallColor: '#E4EBE2',
        trimColor: '#CFD8CD',
        roofColor: '#5B7261',
        awningA: '#FAF3EB',
        awningB: '#5B7261',
        label: 'GALLERY NGHỆ THUẬT',
        texIndex: 2,
        hasBalcony: true,
      },
      {
        id: 'opp_outer_left',
        x: -22.5,
        z: farRowZ,
        rotY: Math.PI,
        width: 8.4,
        depth: 5.0,
        height: 7.3,
        wallColor: '#E9DFD3',
        trimColor: '#D6C9BA',
        roofColor: '#8B5E4B',
        awningA: '#FAF3EB',
        awningB: '#A76D59',
        label: 'TRÀ CHIỀU PARIS',
        texIndex: 3,
        hasBalcony: false,
      },
      {
        id: 'opp_outer_right',
        x: 22.5,
        z: farRowZ,
        rotY: Math.PI,
        width: 8.4,
        depth: 5.0,
        height: 7.0,
        wallColor: '#EEDAD5',
        trimColor: '#DBC6C1',
        roofColor: '#9E615B',
        awningA: '#FAF3EB',
        awningB: '#B87872',
        label: 'TIỆM SÁCH CŨ',
        texIndex: 0,
        hasBalcony: true,
      },
    ],
    [W, L, farRowZ],
  );

  const treePositions = useMemo<Array<{ pos: [number, number, number]; pink: boolean; scale: number }>>(
    () => [
      { pos: [-W / 2 - 4.8, 0, L / 2 + 3.5], pink: true, scale: 1.04 },
      { pos: [W / 2 + 4.8, 0, L / 2 + 3.5], pink: false, scale: 1.06 },
      { pos: [-W / 2 - 9.8, 0, L / 2 + 3.5], pink: false, scale: 1.12 },
      { pos: [W / 2 + 9.8, 0, L / 2 + 3.5], pink: true, scale: 1.04 },
      { pos: [-W / 2 - 18.5, 0, L / 2 + 3.5], pink: true, scale: 1.1 },
      { pos: [W / 2 + 18.5, 0, L / 2 + 3.5], pink: false, scale: 1.08 },
      { pos: [-22.5, 0, farSidewalkZ - 1.4], pink: false, scale: 1.12 },
      { pos: [-13.5, 0, farSidewalkZ - 1.4], pink: true, scale: 1.15 },
      { pos: [-5.5, 0, farSidewalkZ - 1.4], pink: false, scale: 1.04 },
      { pos: [5.5, 0, farSidewalkZ - 1.4], pink: true, scale: 1.1 },
      { pos: [13.5, 0, farSidewalkZ - 1.4], pink: false, scale: 1.12 },
      { pos: [22.5, 0, farSidewalkZ - 1.4], pink: true, scale: 1.1 },
      { pos: [-W / 2 - 2.6, 0, -L / 2 - 2.5], pink: true, scale: 1.08 },
      { pos: [W / 2 + 2.6, 0, -L / 2 - 2.5], pink: false, scale: 1.05 },
    ],
    [W, L, farSidewalkZ],
  );

  const lampPositions = useMemo<Array<[number, number, number]>>(
    () => [
      [-W / 2 - 1.55, 0, L / 2 + 4.1],
      [W / 2 + 1.55, 0, L / 2 + 4.1],
      [-13.5, 0, L / 2 + 4.1],
      [13.5, 0, L / 2 + 4.1],
      [-23.5, 0, L / 2 + 4.1],
      [23.5, 0, L / 2 + 4.1],
      [-16.0, 0, farSidewalkZ - 2.0],
      [-6.0, 0, farSidewalkZ - 2.0],
      [6.0, 0, farSidewalkZ - 2.0],
      [16.0, 0, farSidewalkZ - 2.0],
    ],
    [W, L, farSidewalkZ],
  );

  const pinkTrees = useMemo(() => treePositions.filter((t) => t.pink), [treePositions]);
  const greenTrees = useMemo(() => treePositions.filter((t) => !t.pink), [treePositions]);

  // 6 organic canopy clusters per tree for natural silhouette
  const pinkCanopyCount = pinkTrees.length * 6;
  const greenCanopyCount = greenTrees.length * 6;
  // 26 road dashes + 7 zebra crosswalk stripes = 33 instanced road markings (1 draw call!)
  const roadMarkCount = 33;
  const bollardCount = 12;

  useEffect(() => {
    const dummy = new THREE.Object3D();

    treePositions.forEach((tr, i) => {
      dummy.position.set(tr.pos[0], 1.55 * tr.scale, tr.pos[2]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(tr.scale, tr.scale, tr.scale);
      dummy.updateMatrix();
      trunkRef.current?.setMatrixAt(i, dummy.matrix);
    });

    const populateCrowns = (
      list: typeof treePositions,
      mesh: THREE.InstancedMesh | null,
      shades: readonly string[],
    ) => {
      if (!mesh) return;
      const color = new THREE.Color();
      let idx = 0;
      const offsets: Array<[number, number, number, number]> = [
        [0, 3.68, 0, 0.92],
        [-0.78, 3.22, 0.36, 0.72],
        [0.76, 3.25, -0.32, 0.74],
        [-0.36, 3.45, -0.68, 0.68],
        [0.42, 3.38, 0.64, 0.66],
        [0.05, 4.18, 0.08, 0.62],
      ];
      list.forEach((tr) => {
        offsets.forEach(([ox, oy, oz, sc], oIdx) => {
          dummy.position.set(tr.pos[0] + ox * tr.scale, oy * tr.scale, tr.pos[2] + oz * tr.scale);
          dummy.scale.set(sc * tr.scale, sc * 0.85 * tr.scale, sc * tr.scale);
          dummy.updateMatrix();
          mesh.setMatrixAt(idx, dummy.matrix);
          mesh.setColorAt(idx, color.set(shades[oIdx % shades.length]));
          idx++;
        });
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    };

    populateCrowns(pinkTrees, crownPinkRef.current, ['#F3B8C6', '#F8CDD8', '#EAA8B8']);
    populateCrowns(greenTrees, crownGreenRef.current, ['#7BA675', '#8AB583', '#6A9465']);

    if (trunkRef.current) {
      trunkRef.current.instanceMatrix.needsUpdate = true;
      trunkRef.current.computeBoundingSphere();
    }

    lampPositions.forEach((lp, i) => {
      dummy.position.set(lp[0], 1.85, lp[2]);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      lampPoleRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(lp[0], 3.82, lp[2]);
      dummy.scale.set(1, 1.2, 1);
      dummy.updateMatrix();
      lampGlobeRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (lampPoleRef.current) {
      lampPoleRef.current.instanceMatrix.needsUpdate = true;
      lampPoleRef.current.computeBoundingSphere();
    }
    if (lampGlobeRef.current) {
      lampGlobeRef.current.instanceMatrix.needsUpdate = true;
      lampGlobeRef.current.computeBoundingSphere();
    }

    if (roadMarkRef.current) {
      let idx = 0;
      [-120, -108, -96, -84, -72, -60, -48, -40, -32, -24, -17, -11, -5, 5, 11, 17, 24, 32, 40, 48, 60, 72, 84, 96, 108, 120].forEach((rx) => {
        dummy.position.set(rx, -0.015, roadZ);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.set(2.8, 0.16, 1);
        dummy.updateMatrix();
        roadMarkRef.current!.setMatrixAt(idx++, dummy.matrix);
      });
      [-2.25, -1.5, -0.75, 0, 0.75, 1.5, 2.25].forEach((zx) => {
        dummy.position.set(zx, -0.015, roadZ);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.set(0.42, 6.2, 1);
        dummy.updateMatrix();
        roadMarkRef.current!.setMatrixAt(idx++, dummy.matrix);
      });
      roadMarkRef.current.instanceMatrix.needsUpdate = true;
    }

    if (bollardRef.current) {
      const xs = [-14, -10.5, -7, -3.5, 3.5, 7, 10.5, 14, -5.5, -2.5, 2.5, 5.5];
      xs.forEach((bx, idx) => {
        const bz = idx < 8 ? nearSidewalkZ + 2.0 : farSidewalkZ - 2.2;
        dummy.position.set(bx, 0.36, bz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bollardRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      bollardRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [treePositions, pinkTrees, greenTrees, lampPositions, roadZ, nearSidewalkZ, farSidewalkZ]);

  return (
    <group name="StreetNeighborhood">
      {/* Ground Base Surround */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.09, 5.0]} receiveShadow>
        <planeGeometry args={[320, 220]} />
        <meshStandardMaterial
          color={timeOfDay === 'evening' ? '#1E2330' : '#DFD6C9'}
          roughnessMap={plasterRough}
          roughness={0.95}
        />
      </mesh>

      {/* Near Cobblestone Sidewalk + Granite Curb (260m) */}
      <mesh position={[0, -0.03, nearSidewalkZ]} receiveShadow>
        <boxGeometry args={[260, 0.06, 4.4]} />
        <meshStandardMaterial
          map={cobbleTex}
          color={timeOfDay === 'evening' ? '#6D686E' : '#F3ECE2'}
          roughness={0.86}
        />
      </mesh>
      <mesh position={[0, 0.015, nearSidewalkZ + 2.18]} receiveShadow>
        <boxGeometry args={[260, 0.08, 0.22]} />
        <meshStandardMaterial color="#B5AAA0" roughness={0.78} />
      </mesh>

      {/* Broad 8.2m Boulevard Roadway (260m) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.035, roadZ]} receiveShadow>
        <planeGeometry args={[260, 8.2]} />
        <meshStandardMaterial
          color={timeOfDay === 'evening' ? '#2A2E39' : '#656970'}
          roughness={0.88}
        />
      </mesh>

      {/* Distant boulevard, skyline & neighbor rowhouses culled during deep indoor view */}
      <group visible={!isDeepIndoor}>
        <DistantCitySkyline timeOfDay={timeOfDay} />

        {/* Instanced Road Dashes & Zebra Crosswalk (1 draw call!) */}
        <instancedMesh ref={roadMarkRef} args={[undefined, undefined, roadMarkCount]} frustumCulled={false}>
          <planeGeometry args={[1, 1]} />
          <meshStandardMaterial color="#FAF5EC" roughness={0.84} />
        </instancedMesh>

        {/* Instanced Granite Sidewalk Bollards (1 draw call!) */}
        <instancedMesh ref={bollardRef} args={[undefined, undefined, bollardCount]} frustumCulled={false}>
          <cylinderGeometry args={[0.07, 0.085, 0.72, 10]} />
          <meshStandardMaterial color="#4A4441" metalness={0.45} roughness={0.45} />
        </instancedMesh>

        {/* Far Cobblestone Sidewalk & Pocket Park + Curb (260m) */}
        <mesh position={[0, -0.03, farSidewalkZ]} receiveShadow>
          <boxGeometry args={[260, 0.06, 4.8]} />
          <meshStandardMaterial
            map={cobbleTex}
            color={timeOfDay === 'evening' ? '#68646C' : '#EFE7DC'}
            roughness={0.86}
          />
        </mesh>
        <mesh position={[0, 0.015, farSidewalkZ - 2.38]} receiveShadow>
          <boxGeometry args={[260, 0.08, 0.22]} />
          <meshStandardMaterial color="#B5AAA0" roughness={0.78} />
        </mesh>

        {/* Park Benches with iron armrests across the boulevard */}
        {[-9.5, -1.8, 7.5].map((bx, i) => (
          <group key={i} position={[bx, 0, farSidewalkZ - 1.2]}>
            <RoundedBox args={[1.55, 0.08, 0.48]} radius={0.015} position={[0, 0.44, 0]}>
              <meshStandardMaterial color="#A87952" roughness={0.74} />
            </RoundedBox>
            <RoundedBox args={[1.55, 0.36, 0.06]} radius={0.015} position={[0, 0.72, 0.2]}>
              <meshStandardMaterial color="#A87952" roughness={0.74} />
            </RoundedBox>
            {[-0.72, 0.72].map((ax, aIdx) => (
              <mesh key={aIdx} position={[ax, 0.34, 0]}>
                <boxGeometry args={[0.05, 0.68, 0.48]} />
                <meshStandardMaterial color="#3A3230" metalness={0.6} roughness={0.4} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Neighboring & Opposite Multi-Story Boutiques with 3D Parallax Interior Windows */}
        <Suspense fallback={null}>
          <StorefrontBuildingsLayer
            buildings={buildings}
            plasterRough={plasterRough}
            shingleTex={shingleTex}
            lampsOn={lighting.lampsOn}
            timeOfDay={timeOfDay}
          />
        </Suspense>

        {/* Extended Boulevard CC0 Kenney City Buildings, Trees & Plaza Fountain */}
        <KenneyCityAccentLayer farRowZ={farRowZ} farSidewalkZ={farSidewalkZ} />

        {/* Instanced Multi-Layer Blooming Street Trees */}
        <instancedMesh ref={trunkRef} args={[undefined, undefined, treePositions.length]} frustumCulled={false}>
          <cylinderGeometry args={[0.14, 0.23, 3.1, 8]} />
          <meshStandardMaterial color="#7C563E" roughness={0.88} />
        </instancedMesh>
        <instancedMesh ref={crownPinkRef} args={[undefined, undefined, pinkCanopyCount]} frustumCulled={false}>
          <dodecahedronGeometry args={[1.22, 1]} />
          <meshStandardMaterial color="#ffffff" roughness={0.85} />
        </instancedMesh>
        <instancedMesh ref={crownGreenRef} args={[undefined, undefined, greenCanopyCount]} frustumCulled={false}>
          <dodecahedronGeometry args={[1.22, 1]} />
          <meshStandardMaterial color="#ffffff" roughness={0.85} />
        </instancedMesh>

        {/* Instanced Ornate Streetlamps */}
        <instancedMesh ref={lampPoleRef} args={[undefined, undefined, lampPositions.length]} frustumCulled={false}>
          <cylinderGeometry args={[0.045, 0.08, 3.7, 8]} />
          <meshStandardMaterial color="#383230" metalness={0.65} roughness={0.35} />
        </instancedMesh>
        <instancedMesh ref={lampGlobeRef} args={[undefined, undefined, lampPositions.length]} frustumCulled={false}>
          <sphereGeometry args={[0.19, 10, 10]} />
          <meshStandardMaterial
            color={lighting.lampsOn ? '#FFF4CC' : '#EFE8DC'}
            emissive={lighting.lampsOn ? '#FFB84D' : '#000000'}
            emissiveIntensity={lighting.lampsOn ? 2.4 : 0}
            roughness={0.2}
          />
        </instancedMesh>

        {/* Passing CC0 3D GLB Vehicles across both boulevard lanes */}
        <Suspense fallback={null}>
          <PassingCarGlb
            url="/models/cars/car-hatchback.glb"
            laneZ={roadZ + 1.85}
            direction={1}
            speed={3.2}
            offset={-8}
            targetLength={3.15}
            lightsOn={lighting.lampsOn}
            reducedMotion={reducedMotion}
          />
          <PassingCarGlb
            url="/models/car-van-yellow.glb"
            laneZ={roadZ - 1.85}
            direction={-1}
            speed={2.7}
            offset={12}
            targetLength={3.4}
            lightsOn={lighting.lampsOn}
            reducedMotion={reducedMotion}
          />
          <PassingCarGlb
            url="/models/car-van-red.glb"
            laneZ={roadZ + 1.85}
            direction={1}
            speed={3.2}
            offset={28}
            targetLength={3.4}
            lightsOn={lighting.lampsOn}
            reducedMotion={reducedMotion}
          />
        </Suspense>
      </group>
    </group>
  );
}
