import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSceneStore } from '../../stores/useSceneStore';

const SKY_PALETTES = {
  morning: {
    top: new THREE.Color('#6FA8DC'),
    horizon: new THREE.Color('#F3E8DE'),
    sun: new THREE.Color('#FFF3C4'),
    sunDir: new THREE.Vector3(0.46, 0.34, 0.56).normalize(),
    starStrength: 0.0,
    isMoon: 0.0,
  },
  afternoon: {
    top: new THREE.Color('#7C84B5'),
    horizon: new THREE.Color('#F5BE8E'),
    sun: new THREE.Color('#FFC078'),
    sunDir: new THREE.Vector3(-0.55, 0.24, 0.52).normalize(),
    starStrength: 0.06,
    isMoon: 0.0,
  },
  evening: {
    top: new THREE.Color('#0B1022'),
    horizon: new THREE.Color('#25223B'),
    sun: new THREE.Color('#DCE8FF'),
    sunDir: new THREE.Vector3(0.28, 0.44, 0.55).normalize(),
    starStrength: 0.9,
    isMoon: 1.0,
  },
} as const;

/**
 * NaN-safe procedural gradient Sky Dome with crisp Sun, Crescent Moon, drifting clouds & starfield.
 */
export function SkyDome() {
  const timeOfDay = useSceneStore((s) => s.timeOfDay);
  const weather = useSceneStore((s) => s.weather);

  const uniforms = useMemo(
    () => ({
      uTop: { value: SKY_PALETTES.morning.top.clone() },
      uHorizon: { value: SKY_PALETTES.morning.horizon.clone() },
      uSunColor: { value: SKY_PALETTES.morning.sun.clone() },
      uSunDir: { value: SKY_PALETTES.morning.sunDir.clone() },
      uStars: { value: 0.0 },
      uIsMoon: { value: 0.0 },
      uOvercast: { value: 0.0 },
      uTime: { value: 0.0 },
    }),
    [],
  );

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms,
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position + vec3(1e-5));
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec3 vDir;
          uniform vec3 uTop;
          uniform vec3 uHorizon;
          uniform vec3 uSunColor;
          uniform vec3 uSunDir;
          uniform float uStars;
          uniform float uIsMoon;
          uniform float uOvercast;
          uniform float uTime;

          float hash31(vec3 p) {
            p = fract(p * 0.1031);
            p += dot(p, p.yzx + 33.33);
            return fract((p.x + p.y) * p.z);
          }

          float valueNoise2D(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            float a = hash31(vec3(i, 1.0));
            float b = hash31(vec3(i + vec2(1.0, 0.0), 1.0));
            float c = hash31(vec3(i + vec2(0.0, 1.0), 1.0));
            float d = hash31(vec3(i + vec2(1.0, 1.0), 1.0));
            return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
          }

          void main() {
            vec3 dir = normalize(vDir + vec3(1e-5));
            float h = clamp(dir.y * 0.85 + 0.12, 0.0, 1.0);
            vec3 col = mix(uHorizon, uTop, pow(max(0.0001, h), 0.62));

            // Rain overcast tint
            vec3 rainSky = mix(vec3(0.42, 0.48, 0.56), vec3(0.16, 0.20, 0.28), clamp(uIsMoon, 0.0, 1.0));
            col = mix(col, rainSky, uOvercast * 0.62);

            // Sun or Moon disc + atmospheric halo
            vec3 sunD = normalize(uSunDir + vec3(1e-5));
            float sunDot = clamp(dot(dir, sunD), 0.0, 1.0);
            float crispDisc = smoothstep(0.9986, 0.9994, sunDot);
            float halo = pow(max(0.0001, sunDot), 9.0) * 0.26 * (1.0 - uOvercast * 0.65);

            // Subtle crescent shadow on Moon at night
            vec3 moonCutDir = normalize(sunD + vec3(0.022, 0.012, 0.0));
            float moonCut = 1.0 - smoothstep(0.9988, 0.9995, clamp(dot(dir, moonCutDir), 0.0, 1.0)) * 0.82 * uIsMoon;
            col += uSunColor * (crispDisc * 1.45 * moonCut * (1.0 - uOvercast * 0.7) + halo);

            // Drifting soft clouds above horizon
            if (dir.y > 0.04) {
              vec2 uv = dir.xz / (dir.y + 0.22) * 1.6 + vec2(uTime * 0.014, uTime * 0.006);
              float n = valueNoise2D(uv) * 0.65 + valueNoise2D(uv * 2.3 + 4.1) * 0.35;
              float cloudMask = smoothstep(0.56 - uOvercast * 0.16, 0.82, n) * smoothstep(0.04, 0.25, dir.y);
              vec3 cloudCol = mix(vec3(1.0, 0.98, 0.95), vec3(0.58, 0.63, 0.70), uOvercast);
              cloudCol = mix(cloudCol, vec3(0.24, 0.27, 0.38), uIsMoon * 0.75);
              col = mix(col, cloudCol, cloudMask * (0.42 + uOvercast * 0.32));
            }

            if (uStars > 0.01 && dir.y > 0.06 && uOvercast < 0.7) {
              float s = hash31(floor(dir * 190.0));
              float starMask = smoothstep(0.9965, 0.9995, s) * smoothstep(0.06, 0.35, dir.y);
              col += vec3(0.92, 0.95, 1.0) * starMask * uStars * (1.0 - uOvercast);
            }

            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    [uniforms],
  );

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  useFrame((state, rawDelta) => {
    const dt = 1 - Math.exp(-3.2 * Math.min(rawDelta, 0.05));
    const target = SKY_PALETTES[timeOfDay];
    const targetOvercast = weather === 'rain' ? 0.85 : 0.0;
    uniforms.uTop.value.lerp(target.top, dt);
    uniforms.uHorizon.value.lerp(target.horizon, dt);
    uniforms.uSunColor.value.lerp(target.sun, dt);
    uniforms.uSunDir.value.lerp(target.sunDir, dt).normalize();
    uniforms.uStars.value = THREE.MathUtils.lerp(uniforms.uStars.value, target.starStrength, dt);
    uniforms.uIsMoon.value = THREE.MathUtils.lerp(uniforms.uIsMoon.value, target.isMoon, dt);
    uniforms.uOvercast.value = THREE.MathUtils.lerp(uniforms.uOvercast.value, targetOvercast, dt);
    uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <mesh frustumCulled={false} renderOrder={-10}>
      <sphereGeometry args={[170, 28, 16]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}
