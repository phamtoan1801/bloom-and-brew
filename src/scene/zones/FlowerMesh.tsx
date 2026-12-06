import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { FlowerSpecies } from '../../data/types';
import {
  createCurvedStemGeometry,
  createLeafGeometry,
  createPetalGeometry,
} from '../../engine/proceduralGeometry';
import { getPetalMicroTexture } from '../../engine/proceduralTextures';

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

const SHARED_GEOMS = {
  roseInner: createPetalGeometry({
    length: 0.044,
    width: 0.032,
    cup: 0.015,
    curl: 0.008,
    edgeWave: 0.0015,
    widthSegments: 4,
    lengthSegments: 5,
  }),
  roseMid: createPetalGeometry({
    length: 0.058,
    width: 0.046,
    cup: 0.016,
    curl: -0.008,
    edgeWave: 0.0025,
    widthSegments: 4,
    lengthSegments: 5,
  }),
  roseOuter: createPetalGeometry({
    length: 0.068,
    width: 0.055,
    cup: 0.013,
    curl: -0.019,
    edgeWave: 0.0035,
    widthSegments: 4,
    lengthSegments: 5,
  }),
  tulipPetal: createPetalGeometry({
    length: 0.086,
    width: 0.046,
    cup: 0.017,
    curl: 0.015,
    edgeWave: 0.0012,
    widthSegments: 4,
    lengthSegments: 6,
  }),
  rayPetal: createPetalGeometry({
    length: 0.062,
    width: 0.02,
    cup: 0.004,
    curl: -0.009,
    edgeWave: 0.0012,
    widthSegments: 3,
    lengthSegments: 5,
  }),
  daisyPetal: createPetalGeometry({
    length: 0.052,
    width: 0.015,
    cup: 0.003,
    curl: -0.007,
    edgeWave: 0.0008,
    widthSegments: 3,
    lengthSegments: 5,
  }),
  hydrangeaPetal: createPetalGeometry({
    length: 0.027,
    width: 0.025,
    cup: 0.005,
    curl: -0.004,
    edgeWave: 0.0015,
    widthSegments: 3,
    lengthSegments: 4,
  }),
  lavenderBud: new THREE.SphereGeometry(0.011, 6, 5),
  sepal: createLeafGeometry(0.032, 0.012, 3, 4),
  stemLeaf: createLeafGeometry(0.082, 0.036, 4, 5),
  shelfStem: new THREE.CylinderGeometry(0.0045, 0.006, 0.34, 5),
};

function blendHex(hexA: string, hexB: string, t: number): string {
  const c = new THREE.Color(hexA).lerp(new THREE.Color(hexB), t);
  return `#${c.getHexString()}`;
}

/**
 * Lifelike multi-layered botanical flower blossom + curved stem + veined leaves.
 * Used in Bouquet Builder, Florist Workbench, and Cafe Table bud vases.
 */
export function StylizedFlowerStem({
  species,
  colorHex,
  secondaryHex,
  stemHeight = 0.42,
  scale = 1,
  animateSway = true,
}: {
  species: FlowerSpecies;
  colorHex: string;
  secondaryHex: string;
  stemHeight?: number;
  scale?: number;
  animateSway?: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const petalMicro = useMemo(() => getPetalMicroTexture(), []);
  const midHex = useMemo(() => blendHex(colorHex, secondaryHex, 0.48), [colorHex, secondaryHex]);

  const stemGeom = useMemo(
    () => createCurvedStemGeometry(stemHeight, species === 'tulip' ? 0.018 : 0.011, 0.0068),
    [stemHeight, species],
  );

  useEffect(() => {
    return () => {
      stemGeom.dispose();
    };
  }, [stemGeom]);

  const swaySeed = useMemo(
    () => (colorHex.charCodeAt(1) * 0.37 + stemHeight * 13.7) % (Math.PI * 2),
    [colorHex, stemHeight],
  );

  useFrame((state) => {
    if (!animateSway || !groupRef.current) return;
    const t = state.clock.elapsedTime;
    groupRef.current.rotation.z = Math.sin(t * 1.35 + swaySeed) * 0.022;
    groupRef.current.rotation.x = Math.cos(t * 1.05 + swaySeed) * 0.016;
  });

  // Hydrangea dome floret positions
  const hydrangeaFlorets = useMemo(() => {
    const pts: Array<{ pos: [number, number, number]; rot: [number, number, number]; tint: string }> = [];
    const count = 14;
    for (let i = 0; i < count; i++) {
      const yNorm = 1 - (i / (count - 1)) * 0.68;
      const r = Math.sqrt(Math.max(0, 1 - yNorm * yNorm)) * 0.068;
      const theta = i * GOLDEN_ANGLE;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      const y = yNorm * 0.064 - 0.012;
      const normal = new THREE.Vector3(x, y + 0.03, z).normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
      const euler = new THREE.Euler().setFromQuaternion(quat);
      pts.push({
        pos: [x, y, z],
        rot: [euler.x, euler.y, euler.z],
        tint: i % 3 === 0 ? secondaryHex : i % 2 === 0 ? colorHex : midHex,
      });
    }
    return pts;
  }, [colorHex, secondaryHex, midHex]);

  return (
    <group ref={groupRef} scale={scale}>
      {/* Smooth curved botanical stem */}
      <mesh geometry={stemGeom} castShadow>
        <meshPhysicalMaterial
          color="#4F7D4C"
          roughness={0.62}
          clearcoat={0.12}
          clearcoatRoughness={0.5}
        />
      </mesh>

      {/* Two graceful veined leaves along stem */}
      <mesh
        geometry={SHARED_GEOMS.stemLeaf}
        position={[0.005, stemHeight * 0.42, 0.002]}
        rotation={[0.48, 0.35, -0.88]}
      >
        <meshPhysicalMaterial
          color="#588A52"
          bumpMap={petalMicro}
          bumpScale={0.002}
          roughness={0.54}
          sheen={0.35}
          sheenColor="#A8D09E"
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh
        geometry={SHARED_GEOMS.stemLeaf}
        position={[-0.005, stemHeight * 0.63, -0.002]}
        rotation={[0.42, -2.55, -0.82]}
        scale={0.88}
      >
        <meshPhysicalMaterial
          color="#63965C"
          bumpMap={petalMicro}
          bumpScale={0.002}
          roughness={0.54}
          sheen={0.35}
          sheenColor="#B4DAAB"
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Blossom head at top of stem */}
      <group position={[0, stemHeight, 0]}>
        {species === 'rose' && (
          <group>
            {/* Green receptacle & 5 calyx sepals */}
            <mesh position={[0, -0.006, 0]}>
              <sphereGeometry args={[0.016, 10, 8]} />
              <meshStandardMaterial color="#4D7C49" roughness={0.65} />
            </mesh>
            {[0, 1, 2, 3, 4].map((i) => (
              <mesh
                key={`sep-${i}`}
                geometry={SHARED_GEOMS.sepal}
                position={[0, -0.004, 0]}
                rotation={[1.22, (i / 5) * Math.PI * 2, 0]}
              >
                <meshStandardMaterial color="#568751" roughness={0.65} side={THREE.DoubleSide} />
              </mesh>
            ))}

            {/* Tight center bud swirl */}
            <mesh position={[0, 0.022, 0]} scale={[0.85, 1.25, 0.85]}>
              <sphereGeometry args={[0.017, 12, 10]} />
              <meshPhysicalMaterial
                color={secondaryHex}
                roughness={0.45}
                sheen={0.85}
                sheenColor="#FFFFFF"
              />
            </mesh>

            {/* 5 Inner cupped petals */}
            {[0, 1, 2, 3, 4].map((i) => {
              const yaw = i * GOLDEN_ANGLE;
              return (
                <group key={`in-${i}`} rotation={[0, yaw, 0]}>
                  <mesh
                    geometry={SHARED_GEOMS.roseInner}
                    position={[0, 0.002, 0.009]}
                    rotation={[0.24, 0, 0]}
                  >
                    <meshPhysicalMaterial
                      color={secondaryHex}
                      bumpMap={petalMicro}
                      bumpScale={0.002}
                      roughness={0.44}
                      sheen={0.9}
                      sheenRoughness={0.4}
                      sheenColor="#FFFFFF"
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                </group>
              );
            })}

            {/* 6 Middle lush petals */}
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const yaw = (i + 5) * GOLDEN_ANGLE;
              return (
                <group key={`mid-${i}`} rotation={[0, yaw, 0]}>
                  <mesh
                    geometry={SHARED_GEOMS.roseMid}
                    position={[0, 0, 0.014]}
                    rotation={[0.52 + (i % 2) * 0.06, 0, 0]}
                  >
                    <meshPhysicalMaterial
                      color={midHex}
                      bumpMap={petalMicro}
                      bumpScale={0.0022}
                      roughness={0.46}
                      sheen={0.88}
                      sheenRoughness={0.42}
                      sheenColor={secondaryHex}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                </group>
              );
            })}

            {/* 7 Outer reflexed velvety petals */}
            {[0, 1, 2, 3, 4, 5, 6].map((i) => {
              const yaw = (i + 11) * GOLDEN_ANGLE;
              return (
                <group key={`out-${i}`} rotation={[0, yaw, 0]}>
                  <mesh
                    geometry={SHARED_GEOMS.roseOuter}
                    position={[0, -0.003, 0.018]}
                    rotation={[0.86 + (i % 3) * 0.05, 0, 0]}
                  >
                    <meshPhysicalMaterial
                      color={colorHex}
                      bumpMap={petalMicro}
                      bumpScale={0.0025}
                      roughness={0.48}
                      sheen={0.85}
                      sheenRoughness={0.45}
                      sheenColor={secondaryHex}
                      clearcoat={0.06}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                </group>
              );
            })}
          </group>
        )}

        {species === 'tulip' && (
          <group>
            {/* Pistil & golden stamens inside goblet */}
            <mesh position={[0, 0.026, 0]}>
              <cylinderGeometry args={[0.005, 0.006, 0.042, 8]} />
              <meshStandardMaterial color="#CEDB86" roughness={0.6} />
            </mesh>
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const a = (i / 6) * Math.PI * 2;
              return (
                <mesh
                  key={`st-${i}`}
                  position={[Math.sin(a) * 0.011, 0.036, Math.cos(a) * 0.011]}
                >
                  <capsuleGeometry args={[0.003, 0.01, 4, 6]} />
                  <meshStandardMaterial color="#5A3928" roughness={0.7} />
                </mesh>
              );
            })}

            {/* 3 Inner cupped tepals */}
            {[0, 1, 2].map((i) => (
              <group key={`ti-${i}`} rotation={[0, (i / 3) * Math.PI * 2, 0]}>
                <mesh
                  geometry={SHARED_GEOMS.tulipPetal}
                  position={[0, -0.002, 0.015]}
                  rotation={[0.2, 0, 0]}
                >
                  <meshPhysicalMaterial
                    color={secondaryHex}
                    bumpMap={petalMicro}
                    bumpScale={0.002}
                    roughness={0.38}
                    sheen={0.8}
                    sheenColor="#FFFFFF"
                    clearcoat={0.12}
                    clearcoatRoughness={0.35}
                    side={THREE.DoubleSide}
                  />
                </mesh>
              </group>
            ))}

            {/* 3 Outer cupped tepals offset 60 deg */}
            {[0, 1, 2].map((i) => (
              <group key={`to-${i}`} rotation={[0, ((i + 0.5) / 3) * Math.PI * 2, 0]}>
                <mesh
                  geometry={SHARED_GEOMS.tulipPetal}
                  position={[0, -0.004, 0.019]}
                  rotation={[0.31, 0, 0]}
                  scale={[1.06, 1.0, 1.0]}
                >
                  <meshPhysicalMaterial
                    color={colorHex}
                    bumpMap={petalMicro}
                    bumpScale={0.0022}
                    roughness={0.4}
                    sheen={0.82}
                    sheenColor={secondaryHex}
                    clearcoat={0.12}
                    clearcoatRoughness={0.35}
                    side={THREE.DoubleSide}
                  />
                </mesh>
              </group>
            ))}
          </group>
        )}

        {species === 'sunflower' && (
          <group rotation={[0.52, 0, 0]}>
            {/* Green involucre backing */}
            <mesh position={[0, -0.008, 0]}>
              <cylinderGeometry args={[0.044, 0.022, 0.018, 14]} />
              <meshStandardMaterial color="#4E7C47" roughness={0.72} />
            </mesh>
            {Array.from({ length: 12 }).map((_, i) => (
              <group key={`sf-sep-${i}`} rotation={[0, (i / 12) * Math.PI * 2, 0]}>
                <mesh
                  geometry={SHARED_GEOMS.sepal}
                  position={[0, -0.004, 0.036]}
                  rotation={[1.38, 0, 0]}
                >
                  <meshStandardMaterial color="#588950" roughness={0.7} side={THREE.DoubleSide} />
                </mesh>
              </group>
            ))}

            {/* Dark velvety Fibonacci seed disc + golden pollen ring */}
            <mesh position={[0, 0.006, 0]} scale={[1, 0.36, 1]}>
              <sphereGeometry args={[0.044, 18, 12]} />
              <meshPhysicalMaterial
                color={secondaryHex}
                bumpMap={petalMicro}
                bumpScale={0.005}
                roughness={0.88}
                sheen={0.35}
                sheenColor="#C68B3E"
              />
            </mesh>
            <mesh position={[0, 0.01, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.036, 0.0045, 8, 20]} />
              <meshStandardMaterial color="#E6A124" roughness={0.75} />
            </mesh>

            {/* 18 Radiating golden ray petals in 2 offset rings */}
            {Array.from({ length: 18 }).map((_, i) => {
              const ring = i % 2;
              const yaw = (i / 18) * Math.PI * 2;
              return (
                <group key={`ray-${i}`} rotation={[0, yaw, 0]}>
                  <mesh
                    geometry={SHARED_GEOMS.rayPetal}
                    position={[0, 0.003 - ring * 0.003, 0.035]}
                    rotation={[1.42 + ring * 0.08, 0, 0]}
                  >
                    <meshPhysicalMaterial
                      color={ring === 0 ? colorHex : '#F8CF58'}
                      bumpMap={petalMicro}
                      bumpScale={0.002}
                      roughness={0.48}
                      sheen={0.75}
                      sheenColor="#FFF2B2"
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                </group>
              );
            })}
          </group>
        )}

        {species === 'daisy' && (
          <group rotation={[0.32, 0, 0]}>
            {/* Green calyx cup */}
            <mesh position={[0, -0.006, 0]}>
              <cylinderGeometry args={[0.022, 0.01, 0.014, 12]} />
              <meshStandardMaterial color="#578851" roughness={0.7} />
            </mesh>

            {/* Warm golden-yellow dome disc */}
            <mesh position={[0, 0.006, 0]} scale={[1, 0.52, 1]}>
              <sphereGeometry args={[0.024, 14, 10]} />
              <meshPhysicalMaterial
                color={secondaryHex}
                bumpMap={petalMicro}
                bumpScale={0.004}
                roughness={0.76}
                sheen={0.5}
                sheenColor="#FFF0A6"
              />
            </mesh>

            {/* 16 Delicate ivory-white ray florets */}
            {Array.from({ length: 16 }).map((_, i) => {
              const yaw = (i / 16) * Math.PI * 2;
              return (
                <group key={`ds-${i}`} rotation={[0, yaw, 0]}>
                  <mesh
                    geometry={SHARED_GEOMS.daisyPetal}
                    position={[0, 0.002, 0.018]}
                    rotation={[1.44 + (i % 2) * 0.06, 0, 0]}
                  >
                    <meshPhysicalMaterial
                      color={colorHex}
                      bumpMap={petalMicro}
                      bumpScale={0.0016}
                      roughness={0.42}
                      sheen={0.8}
                      sheenColor="#FFFFFF"
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                </group>
              );
            })}
          </group>
        )}

        {species === 'lavender' && (
          <group>
            {/* Slender spike axis */}
            <mesh position={[0, 0.075, 0]}>
              <cylinderGeometry args={[0.0028, 0.005, 0.15, 6]} />
              <meshStandardMaterial color="#6A8E69" roughness={0.75} />
            </mesh>
            {/* Whorls of fragrant lavender calyx buds */}
            {[0.012, 0.034, 0.056, 0.078, 0.098, 0.118, 0.136].map((y, tierIdx) => {
              const budsInWhorl = tierIdx >= 5 ? 4 : 5;
              const r = 0.016 * (1 - tierIdx * 0.09);
              const s = 1 - tierIdx * 0.08;
              return (
                <group key={`lav-t-${tierIdx}`} position={[0, y, 0]} rotation={[0, tierIdx * 0.65, 0]}>
                  {Array.from({ length: budsInWhorl }).map((_, bIdx) => {
                    const a = (bIdx / budsInWhorl) * Math.PI * 2;
                    return (
                      <mesh
                        key={bIdx}
                        geometry={SHARED_GEOMS.lavenderBud}
                        position={[Math.sin(a) * r, 0, Math.cos(a) * r]}
                        rotation={[0.45, a, 0]}
                        scale={[0.72 * s, 1.45 * s, 0.72 * s]}
                      >
                        <meshPhysicalMaterial
                          color={(tierIdx + bIdx) % 2 === 0 ? colorHex : secondaryHex}
                          roughness={0.58}
                          sheen={0.85}
                          sheenColor="#EFE6FF"
                        />
                      </mesh>
                    );
                  })}
                </group>
              );
            })}
          </group>
        )}

        {species === 'hydrangea' && (
          <group position={[0, 0.024, 0]}>
            {/* Soft foliage cushion beneath hydrangea cloud */}
            {[0, 1, 2].map((i) => (
              <mesh
                key={`hy-l-${i}`}
                geometry={SHARED_GEOMS.stemLeaf}
                position={[0, -0.022, 0]}
                rotation={[1.25, (i / 3) * Math.PI * 2, 0]}
                scale={0.85}
              >
                <meshPhysicalMaterial
                  color="#5B8B56"
                  roughness={0.58}
                  side={THREE.DoubleSide}
                />
              </mesh>
            ))}

            {/* 14 Four-petaled hydrangea florets arranged on a dome */}
            {hydrangeaFlorets.map((fl, fIdx) => (
              <group key={fIdx} position={fl.pos} rotation={fl.rot}>
                <mesh position={[0, 0.004, 0]}>
                  <sphereGeometry args={[0.0042, 6, 6]} />
                  <meshStandardMaterial color="#FFF6C9" roughness={0.5} />
                </mesh>
                {[0, 1, 2, 3].map((pIdx) => (
                  <group key={pIdx} rotation={[0, (pIdx / 4) * Math.PI * 2 + 0.35, 0]}>
                    <mesh
                      geometry={SHARED_GEOMS.hydrangeaPetal}
                      position={[0, 0, 0.004]}
                      rotation={[1.18, 0, 0]}
                    >
                      <meshPhysicalMaterial
                        color={fl.tint}
                        bumpMap={petalMicro}
                        bumpScale={0.0018}
                        roughness={0.46}
                        sheen={0.85}
                        sheenColor="#FFFFFF"
                        side={THREE.DoubleSide}
                      />
                    </mesh>
                  </group>
                ))}
              </group>
            ))}
          </group>
        )}
      </group>
    </group>
  );
}

export interface InstancedBouquetSpec {
  position: [number, number, number];
  colorHex: string;
  secondaryHex: string;
  species?: FlowerSpecies;
  scale?: number;
}

const SHARED_DISC_GEOM = new THREE.SphereGeometry(0.032, 10, 8);

/**
 * High-realism multi-species instanced shelf & market bouquets:
 * Renders submerged stems, veined foliage collar, cupped rose/tulip/hydrangea petals,
 * radiating sunflower/daisy petals + seed discs, and lavender/filler florets in <= 7 draw calls!
 */
export function InstancedShelfBlooms({
  bouquets,
}: {
  bouquets: InstancedBouquetSpec[];
}) {
  const outerPetalsRef = useRef<THREE.InstancedMesh>(null);
  const innerPetalsRef = useRef<THREE.InstancedMesh>(null);
  const rayPetalsRef = useRef<THREE.InstancedMesh>(null);
  const discCenterRef = useRef<THREE.InstancedMesh>(null);
  const floretBudsRef = useRef<THREE.InstancedMesh>(null);
  const stemsRef = useRef<THREE.InstancedMesh>(null);
  const leavesRef = useRef<THREE.InstancedMesh>(null);

  const petalMicro = useMemo(() => getPetalMicroTexture(), []);

  const stemsPerVase = 11;
  const leavesPerVase = 8;

  const counts = useMemo(() => {
    let outer = 0;
    let inner = 0;
    let rays = 0;
    let discs = 0;
    let florets = 0;
    bouquets.forEach((b) => {
      const sp = b.species ?? 'rose';
      if (sp === 'sunflower' || sp === 'daisy') {
        discs += stemsPerVase;
        rays += stemsPerVase * 12;
      } else if (sp === 'lavender') {
        florets += stemsPerVase * 14;
      } else {
        outer += stemsPerVase * 6;
        inner += stemsPerVase * 5;
      }
    });
    return {
      stems: bouquets.length * stemsPerVase,
      leaves: bouquets.length * leavesPerVase,
      outer,
      inner,
      rays,
      discs,
      florets,
    };
  }, [bouquets]);

  useEffect(() => {
    const outerMesh = outerPetalsRef.current;
    const innerMesh = innerPetalsRef.current;
    const rayMesh = rayPetalsRef.current;
    const discMesh = discCenterRef.current;
    const floretMesh = floretBudsRef.current;
    const stemMesh = stemsRef.current;
    const leafMesh = leavesRef.current;
    if (!stemMesh || !leafMesh) return;

    const bloomCenter = new THREE.Object3D();
    const child = new THREE.Object3D();
    const color = new THREE.Color();
    const upVec = new THREE.Vector3(0, 1, 0);
    const startVec = new THREE.Vector3();
    const endVec = new THREE.Vector3();
    const midVec = new THREE.Vector3();
    const dirVec = new THREE.Vector3();

    let stemIdx = 0;
    let outerIdx = 0;
    let innerIdx = 0;
    let rayIdx = 0;
    let discIdx = 0;
    let floretIdx = 0;
    let leafIdx = 0;

    bouquets.forEach((b, bIndex) => {
      const sp = b.species ?? 'rose';
      const bScale = b.scale ?? 1;
      const primary = new THREE.Color(b.colorHex);
      const secondary = new THREE.Color(b.secondaryHex);
      const mid = primary.clone().lerp(secondary, 0.45);

      for (let l = 0; l < leavesPerVase; l++) {
        const la = (l / leavesPerVase) * Math.PI * 2 + bIndex * 0.4;
        bloomCenter.position.set(
          b.position[0] + Math.sin(la) * 0.068 * bScale,
          b.position[1] + 0.215 * bScale,
          b.position[2] + Math.cos(la) * 0.068 * bScale,
        );
        bloomCenter.rotation.set(0, la, 0);
        bloomCenter.rotateX(1.12 + (l % 2) * 0.18);
        bloomCenter.scale.setScalar((0.95 + (l % 3) * 0.1) * bScale);
        bloomCenter.updateMatrix();
        leafMesh.setMatrixAt(leafIdx, bloomCenter.matrix);
        color.set(l % 2 === 0 ? '#588953' : '#6A9B64');
        leafMesh.setColorAt(leafIdx, color);
        leafIdx++;
      }

      for (let i = 0; i < stemsPerVase; i++) {
        const r = i === 0 ? 0 : (0.046 + Math.sqrt(i / stemsPerVase) * 0.098) * bScale;
        const a = i * GOLDEN_ANGLE + bIndex * 0.7;
        const headX = b.position[0] + Math.cos(a) * r;
        const headZ = b.position[2] + Math.sin(a) * r;
        const headY =
          b.position[1] +
          (0.265 + (i === 0 ? 0.055 : (1 - (r / Math.max(0.01, bScale)) * 3.2) * 0.048)) * bScale;

        const baseX = b.position[0] + Math.cos(a + Math.PI) * (r * 0.32);
        const baseZ = b.position[2] + Math.sin(a + Math.PI) * (r * 0.32);
        const baseY = b.position[1] + 0.025 * bScale;

        startVec.set(baseX, baseY, baseZ);
        endVec.set(headX, headY, headZ);
        midVec.copy(startVec).add(endVec).multiplyScalar(0.5);
        dirVec.copy(endVec).sub(startVec);
        const len = dirVec.length();

        child.position.copy(midVec);
        child.quaternion.setFromUnitVectors(upVec, dirVec.normalize());
        child.scale.set(bScale, len / 0.34, bScale);
        child.updateMatrix();
        stemMesh.setMatrixAt(stemIdx, child.matrix);
        color.set(i % 2 === 0 ? '#4D7C49' : '#5C8D56');
        stemMesh.setColorAt(stemIdx, color);
        stemIdx++;

        bloomCenter.position.copy(endVec);
        bloomCenter.quaternion.copy(child.quaternion);
        bloomCenter.rotateY(i * 1.1);
        const bloomScale = (i === 0 ? 0.92 : 0.76 + (i % 3) * 0.08) * bScale;
        bloomCenter.scale.setScalar(bloomScale);
        bloomCenter.updateMatrix();

        if (sp === 'sunflower' || sp === 'daisy') {
          if (discMesh) {
            child.matrix.copy(bloomCenter.matrix);
            child.matrix.decompose(child.position, child.quaternion, child.scale);
            child.rotateX(sp === 'sunflower' ? 0.45 : 0.25);
            const discScale = sp === 'sunflower' ? 1.15 : 0.65;
            child.scale.multiply(new THREE.Vector3(discScale, discScale * 0.42, discScale));
            child.updateMatrix();
            discMesh.setMatrixAt(discIdx, child.matrix);
            discMesh.setColorAt(discIdx, secondary);
            discIdx++;
          }
          if (rayMesh) {
            for (let p = 0; p < 12; p++) {
              const pyaw = (p / 12) * Math.PI * 2 + i * 0.2;
              child.matrix.copy(bloomCenter.matrix);
              child.matrix.decompose(child.position, child.quaternion, child.scale);
              child.rotateX(sp === 'sunflower' ? 0.45 : 0.25);
              child.rotateY(pyaw);
              child.translateZ((sp === 'sunflower' ? 0.026 : 0.015) * bloomScale);
              child.rotateX(1.42 + (p % 2) * 0.07);
              if (sp === 'daisy') child.scale.multiplyScalar(0.75);
              child.updateMatrix();
              rayMesh.setMatrixAt(rayIdx, child.matrix);
              rayMesh.setColorAt(rayIdx, p % 2 === 0 ? primary : mid);
              rayIdx++;
            }
          }
        } else if (sp === 'lavender') {
          if (floretMesh) {
            for (let f = 0; f < 14; f++) {
              const tier = Math.floor(f / 2);
              const fa = f * GOLDEN_ANGLE;
              const fr = 0.013 * (1 - tier * 0.08) * bloomScale;
              child.matrix.copy(bloomCenter.matrix);
              child.matrix.decompose(child.position, child.quaternion, child.scale);
              child.translateY((-0.05 + tier * 0.017) * bloomScale);
              child.translateX(Math.cos(fa) * fr);
              child.translateZ(Math.sin(fa) * fr);
              child.scale.multiply(new THREE.Vector3(0.75, 1.35, 0.75));
              child.updateMatrix();
              floretMesh.setMatrixAt(floretIdx, child.matrix);
              floretMesh.setColorAt(floretIdx, f % 2 === 0 ? primary : secondary);
              floretIdx++;
            }
          }
        } else {
          const isTulip = sp === 'tulip';
          const isHydrangea = sp === 'hydrangea';
          if (outerMesh) {
            for (let p = 0; p < 6; p++) {
              const pyaw = (p / 6) * Math.PI * 2 + i * 0.3;
              child.matrix.copy(bloomCenter.matrix);
              child.matrix.decompose(child.position, child.quaternion, child.scale);
              child.rotateY(pyaw);
              child.translateZ((isTulip ? 0.016 : 0.012) * bloomScale);
              child.rotateX(isTulip ? 0.28 + (p % 2) * 0.06 : isHydrangea ? 1.05 : 0.84 + (p % 2) * 0.08);
              if (isHydrangea) child.scale.multiplyScalar(0.68);
              child.updateMatrix();
              outerMesh.setMatrixAt(outerIdx, child.matrix);
              outerMesh.setColorAt(outerIdx, p % 2 === 0 ? primary : mid);
              outerIdx++;
            }
          }
          if (innerMesh) {
            for (let p = 0; p < 5; p++) {
              const pyaw = p * GOLDEN_ANGLE + 0.4;
              child.matrix.copy(bloomCenter.matrix);
              child.matrix.decompose(child.position, child.quaternion, child.scale);
              child.rotateY(pyaw);
              child.translateY(0.004 * bloomScale);
              child.translateZ(0.007 * bloomScale);
              child.rotateX(isTulip ? 0.16 : isHydrangea ? 0.65 : 0.32 + p * 0.06);
              child.scale.multiplyScalar(isHydrangea ? 0.65 : 0.82);
              child.updateMatrix();
              innerMesh.setMatrixAt(innerIdx, child.matrix);
              innerMesh.setColorAt(innerIdx, p < 2 ? secondary : mid);
              innerIdx++;
            }
          }
        }
      }
    });

    for (const m of [outerMesh, innerMesh, rayMesh, discMesh, floretMesh, stemMesh, leafMesh]) {
      if (!m) continue;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
    }
  }, [bouquets]);

  if (bouquets.length === 0) return null;

  return (
    <group>
      <instancedMesh
        key={`stems-${counts.stems}`}
        ref={stemsRef}
        args={[SHARED_GEOMS.shelfStem, undefined, counts.stems]}
        frustumCulled={false}
      >
        <meshStandardMaterial roughness={0.65} />
      </instancedMesh>

      <instancedMesh
        key={`leaves-${counts.leaves}`}
        ref={leavesRef}
        args={[SHARED_GEOMS.stemLeaf, undefined, counts.leaves]}
        frustumCulled={false}
      >
        <meshPhysicalMaterial
          bumpMap={petalMicro}
          bumpScale={0.002}
          roughness={0.55}
          sheen={0.35}
          sheenColor="#B5DBAE"
          side={THREE.DoubleSide}
        />
      </instancedMesh>

      {counts.outer > 0 && (
        <instancedMesh
          key={`outer-${counts.outer}`}
          ref={outerPetalsRef}
          args={[SHARED_GEOMS.roseOuter, undefined, counts.outer]}
          frustumCulled={false}
        >
          <meshPhysicalMaterial
            bumpMap={petalMicro}
            bumpScale={0.0022}
            roughness={0.46}
            sheen={0.85}
            sheenRoughness={0.44}
            sheenColor="#FFFFFF"
            side={THREE.DoubleSide}
          />
        </instancedMesh>
      )}

      {counts.inner > 0 && (
        <instancedMesh
          key={`inner-${counts.inner}`}
          ref={innerPetalsRef}
          args={[SHARED_GEOMS.roseMid, undefined, counts.inner]}
          frustumCulled={false}
        >
          <meshPhysicalMaterial
            bumpMap={petalMicro}
            bumpScale={0.0018}
            roughness={0.42}
            sheen={0.9}
            sheenRoughness={0.38}
            sheenColor="#FFFFFF"
            side={THREE.DoubleSide}
          />
        </instancedMesh>
      )}

      {counts.rays > 0 && (
        <instancedMesh
          key={`rays-${counts.rays}`}
          ref={rayPetalsRef}
          args={[SHARED_GEOMS.rayPetal, undefined, counts.rays]}
          frustumCulled={false}
        >
          <meshPhysicalMaterial
            bumpMap={petalMicro}
            bumpScale={0.0018}
            roughness={0.46}
            sheen={0.75}
            sheenColor="#FFF5CC"
            side={THREE.DoubleSide}
          />
        </instancedMesh>
      )}

      {counts.discs > 0 && (
        <instancedMesh
          key={`discs-${counts.discs}`}
          ref={discCenterRef}
          args={[SHARED_DISC_GEOM, undefined, counts.discs]}
          frustumCulled={false}
        >
          <meshStandardMaterial roughness={0.85} />
        </instancedMesh>
      )}

      {counts.florets > 0 && (
        <instancedMesh
          key={`florets-${counts.florets}`}
          ref={floretBudsRef}
          args={[SHARED_GEOMS.lavenderBud, undefined, counts.florets]}
          frustumCulled={false}
        >
          <meshPhysicalMaterial roughness={0.55} sheen={0.8} sheenColor="#F3EBFF" />
        </instancedMesh>
      )}
    </group>
  );
}
