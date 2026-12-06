import { useMemo, useRef } from 'react';
import { Environment, Lightformer } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { LIGHTING_PRESETS } from '../../config/lightingPresets';
import { getEffectiveShopDimensions } from '../../config/shopDimensions';
import { FLOOR2_ELEVATION } from '../../engine/spatialNavigation';
import { useGameConfigStore } from '../../stores/useGameConfigStore';
import { useLayoutStore } from '../../stores/useLayoutStore';
import { useSceneStore } from '../../stores/useSceneStore';
import { SkyDome } from './SkyDome';

export function TimeLightingRig({
  enableShadows,
  shadowMapSize,
}: {
  enableShadows: boolean;
  shadowMapSize: number;
}) {
  const timeOfDay = useSceneStore((s) => s.timeOfDay);
  const weather = useSceneStore((s) => s.weather);
  const qualityPreset = useGameConfigStore((s) => s.qualityPreset);
  const activeLayout = useLayoutStore((s) => s.activeLayout);
  const dims = useMemo(() => getEffectiveShopDimensions(activeLayout), [activeLayout]);
  const shadowSpan = Math.max(dims.width, dims.length) * 0.92;
  const preset = LIGHTING_PRESETS[timeOfDay];
  const { scene } = useThree();

  const ambientRef = useRef<THREE.AmbientLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const f1LampRef = useRef<THREE.PointLight>(null);
  const f2LampRef = useRef<THREE.PointLight>(null);
  const streetLampRef = useRef<THREE.PointLight>(null);

  const targetColors = useMemo(
    () => ({
      sky: new THREE.Color(),
      fog: new THREE.Color(),
      ambient: new THREE.Color(),
      hemiSky: new THREE.Color(),
      hemiGround: new THREE.Color(),
      sun: new THREE.Color(),
      lamp: new THREE.Color(),
    }),
    [],
  );

  const targetSunPos = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, rawDelta) => {
    const dt = 1 - Math.exp(-3.5 * Math.min(rawDelta, 0.05));

    targetColors.sky.set(preset.skyColor);
    if (scene.background instanceof THREE.Color) {
      scene.background.lerp(targetColors.sky, dt);
    } else {
      scene.background = targetColors.sky.clone();
    }

    if (scene.fog instanceof THREE.Fog) {
      targetColors.fog.set(preset.fogColor);
      scene.fog.color.lerp(targetColors.fog, dt);
    }

    if (ambientRef.current) {
      targetColors.ambient.set(preset.ambientColor);
      ambientRef.current.color.lerp(targetColors.ambient, dt);
      ambientRef.current.intensity = THREE.MathUtils.lerp(
        ambientRef.current.intensity,
        preset.ambientIntensity * 0.9,
        dt,
      );
    }

    if (hemiRef.current) {
      targetColors.hemiSky.set(preset.hemiSky);
      targetColors.hemiGround.set(preset.hemiGround);
      hemiRef.current.color.lerp(targetColors.hemiSky, dt);
      hemiRef.current.groundColor.lerp(targetColors.hemiGround, dt);
      hemiRef.current.intensity = THREE.MathUtils.lerp(
        hemiRef.current.intensity,
        preset.hemiIntensity,
        dt,
      );
    }

    if (sunRef.current) {
      targetColors.sun.set(preset.sunColor);
      sunRef.current.color.lerp(targetColors.sun, dt);
      const sunWeatherMul = weather === 'rain' ? 0.58 : 1.0;
      sunRef.current.intensity = THREE.MathUtils.lerp(
        sunRef.current.intensity,
        preset.sunIntensity * sunWeatherMul,
        dt,
      );
      targetSunPos.set(
        preset.sunPosition[0] * 1.4,
        preset.sunPosition[1] * 1.55,
        preset.sunPosition[2] * 1.4,
      );
      sunRef.current.position.lerp(targetSunPos, dt);
    }

    targetColors.lamp.set(preset.lampColor);
    const desiredLamp = preset.lampsOn || weather === 'rain' ? preset.lampIntensity : 0.16;
    for (const ref of [f1LampRef, f2LampRef, streetLampRef]) {
      if (ref.current) {
        ref.current.color.lerp(targetColors.lamp, dt);
        ref.current.intensity = THREE.MathUtils.lerp(
          ref.current.intensity,
          desiredLamp * 1.35,
          dt,
        );
      }
    }
  });

  const envIntensity = timeOfDay === 'evening' ? 0.55 : timeOfDay === 'afternoon' ? 0.74 : 0.85;
  const windowPanelIntensity = timeOfDay === 'evening' ? 0.45 : timeOfDay === 'afternoon' ? 2.8 : 3.4;

  return (
    <>
      <SkyDome />
      <color attach="background" args={[preset.skyColor]} />
      <fog attach="fog" args={[preset.fogColor, 32, 165]} />

      <Environment
        key={timeOfDay}
        resolution={qualityPreset === 'ultra' ? 256 : 128}
        frames={1}
        environmentIntensity={envIntensity}
      >
        <Lightformer
          form="rect"
          intensity={timeOfDay === 'evening' ? 0.6 : 1.65}
          color={preset.hemiSky}
          scale={[20, 16, 1]}
          position={[0, 10, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={windowPanelIntensity}
          color={preset.windowGlowColor}
          scale={[8, 4, 1]}
          position={[-7, 3.5, 2.5]}
          rotation={[0, Math.PI / 2, 0]}
        />
        <Lightformer
          form="rect"
          intensity={windowPanelIntensity * 0.85}
          color={preset.windowGlowColor}
          scale={[8, 4, 1]}
          position={[7, 3.5, 2.5]}
          rotation={[0, -Math.PI / 2, 0]}
        />
        <Lightformer
          form="ring"
          intensity={preset.lampsOn ? 3.5 : 1.0}
          color={preset.lampColor}
          scale={3.6}
          position={[0, 5.2, 1.5]}
          rotation={[Math.PI / 2, 0, 0]}
        />
      </Environment>

      <ambientLight
        ref={ambientRef}
        intensity={preset.ambientIntensity * 0.9}
        color={preset.ambientColor}
      />
      <hemisphereLight
        ref={hemiRef}
        args={[preset.hemiSky, preset.hemiGround, preset.hemiIntensity]}
      />

      {/* Primary sunlight / moonlight casting shadows across both stories and street */}
      <directionalLight
        ref={sunRef}
        position={[preset.sunPosition[0] * 1.4, preset.sunPosition[1] * 1.55, preset.sunPosition[2] * 1.4]}
        intensity={preset.sunIntensity}
        color={preset.sunColor}
        castShadow={enableShadows}
        shadow-mapSize-width={shadowMapSize}
        shadow-mapSize-height={shadowMapSize}
        shadow-camera-near={1}
        shadow-camera-far={45}
        shadow-camera-left={-shadowSpan}
        shadow-camera-right={shadowSpan}
        shadow-camera-top={shadowSpan}
        shadow-camera-bottom={-shadowSpan}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
      />

      {/* Floor 1 warm interior fill */}
      <pointLight
        ref={f1LampRef}
        position={[0.4, 2.7, 0.8]}
        intensity={preset.lampIntensity * 1.2}
        distance={10.5}
        decay={1.7}
        color={preset.lampColor}
      />
      {/* Floor 2 cozy cafe lounge fill */}
      <pointLight
        ref={f2LampRef}
        position={[-0.2, FLOOR2_ELEVATION + 2.6, -0.5]}
        intensity={preset.lampIntensity * 1.2}
        distance={11.0}
        decay={1.7}
        color={preset.lampColor}
      />
      {/* Front storefront & balcony streetlamp glow */}
      <pointLight
        ref={streetLampRef}
        position={[0, 4.4, dims.length / 2 + 2.6]}
        intensity={preset.lampIntensity}
        distance={14.0}
        decay={1.65}
        color={preset.lampColor}
      />
    </>
  );
}
