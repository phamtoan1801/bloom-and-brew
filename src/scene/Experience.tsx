import { useEffect, useMemo, useRef } from 'react';
import { ContactShadows, PerformanceMonitor, Sparkles } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { getEffectiveShopDimensions } from '../config/shopDimensions';
import type { CapabilityProfile } from '../engine/deviceTier';
import { useGameConfigStore } from '../stores/useGameConfigStore';
import { useLayoutStore } from '../stores/useLayoutStore';
import { useNavigationStore } from '../stores/useNavigationStore';
import { useSceneStore } from '../stores/useSceneStore';
import { ShopShell } from './architecture/ShopShell';
import { CameraRig } from './camera/CameraRig';
import { BuildingExterior } from './environment/BuildingExterior';
import { StreetNeighborhood } from './environment/StreetNeighborhood';
import { DimensionRuler } from './helpers/DimensionRuler';
import { PostProcessingRig } from './lighting/PostProcessingRig';
import { TimeLightingRig } from './lighting/TimeLightingRig';
import { CozyShopVfx } from './vfx/CozyShopVfx';
import { ShopFurnitureLayer } from './zones/FurnitureModels';
import { preloadFreeFurnitureModels } from './zones/GlbFurnitureModel';
import { ShopInteriorDecor } from './zones/ShopInteriorDecor';
import { ShopPets } from './zones/ShopPets';

declare global {
  interface Window {
    __BLOOM_STATS__?: {
      fps: number;
      drawCalls: number;
      triangles: number;
      geometries: number;
      textures: number;
    };
    __THREE_GAME_DIAGNOSTICS__?: {
      renderer: {
        calls: number;
        triangles: number;
        geometries: number;
        textures: number;
        points: number;
        lines: number;
        programs: number;
      };
      state: Record<string, unknown>;
    };
    __THREE_GAME_TEST_HOOKS__?: {
      setState: (name: string) => { state: string };
      seed: (n: number) => void;
      setPausedForScreenshot: (paused: boolean) => void;
      setReducedMotion: (reduced: boolean) => void;
      hideDebugUi: (hide: boolean) => void;
    };
  }
}

function RendererStatsProbe() {
  const { gl } = useThree();
  const frames = useRef(0);
  const accTime = useRef(0);
  const latestFps = useRef(60);

  useFrame((_, delta) => {
    frames.current += 1;
    accTime.current += delta;
    const composerStats = window.__BLOOM_COMPOSER_STATS__;
    const rawCalls = composerStats ? composerStats.calls : gl.info.render.calls;
    const rawTris = composerStats ? composerStats.triangles : gl.info.render.triangles;
    const calls = Number.isFinite(rawCalls) ? rawCalls : 0;
    const triangles = Number.isFinite(rawTris) ? rawTris : 0;

    if (accTime.current >= 0.5) {
      latestFps.current = Math.round(frames.current / accTime.current);
      window.__BLOOM_STATS__ = {
        fps: latestFps.current,
        drawCalls: calls,
        triangles,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
      };
      frames.current = 0;
      accTime.current = 0;
    }

    const nav = useNavigationStore.getState();
    const sceneState = useSceneStore.getState();
    const cfg = useGameConfigStore.getState();
    const layout = useLayoutStore.getState();

    window.__THREE_GAME_DIAGNOSTICS__ = {
      renderer: {
        calls,
        triangles,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
        points: gl.info.render.points,
        lines: gl.info.render.lines,
        programs: gl.info.programs?.length ?? 0,
      },
      state: {
        mode: nav.mode,
        zone: nav.currentZone,
        timeOfDay: sceneState.timeOfDay,
        qualityPreset: cfg.qualityPreset,
        layoutId: layout.activeLayout.id,
        fps: latestFps.current,
      },
    };
  });

  useEffect(() => {
    return () => {
      window.__THREE_GAME_DIAGNOSTICS__ = undefined;
    };
  }, []);

  return null;
}

export function Experience({ capability }: { capability: CapabilityProfile }) {
  const setDpr = useSceneStore((s) => s.setDpr);
  const setSceneReady = useSceneStore((s) => s.setSceneReady);
  const timeOfDay = useSceneStore((s) => s.timeOfDay);
  const activeLayout = useLayoutStore((s) => s.activeLayout);

  const shadowsEnabled = useGameConfigStore((s) => s.shadowsEnabled);
  const qualityPreset = useGameConfigStore((s) => s.qualityPreset);
  const dprCap = useGameConfigStore((s) => s.dprCap);
  const vfxEnabled = useGameConfigStore((s) => s.vfxEnabled);
  const bloomEnabled = useGameConfigStore((s) => s.bloomEnabled);
  const adaptiveDpr = useGameConfigStore((s) => s.adaptiveDpr);

  const dims = useMemo(() => getEffectiveShopDimensions(activeLayout), [activeLayout]);

  const effectiveShadows = capability.enableShadows && shadowsEnabled && qualityPreset !== 'low';
  const effectiveShadowMapSize =
    qualityPreset === 'ultra' ? 2048 : qualityPreset === 'high' ? 1024 : 512;
  const enableBloom = bloomEnabled && qualityPreset !== 'low' && !capability.isMobile;

  useEffect(() => {
    preloadFreeFurnitureModels();
    const timer = window.setTimeout(() => {
      setSceneReady(true);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [setSceneReady]);

  return (
    <PerformanceMonitor
      onDecline={() => {
        if (adaptiveDpr) setDpr(1);
      }}
      onIncline={() => {
        if (adaptiveDpr) setDpr(Math.min(dprCap, capability.recommendedDpr));
      }}
    >
      <RendererStatsProbe />
      <TimeLightingRig
        enableShadows={effectiveShadows}
        shadowMapSize={effectiveShadowMapSize}
      />

      {qualityPreset !== 'low' && (
        <ContactShadows
          key={activeLayout.id}
          position={[0, 0.005, 0]}
          opacity={0.36}
          scale={Math.max(dims.width, dims.length) - 0.3}
          blur={2.1}
          far={2.6}
          resolution={qualityPreset === 'ultra' || qualityPreset === 'high' ? 512 : 256}
          frames={1}
          color="#3A2318"
        />
      )}

      {vfxEnabled && qualityPreset !== 'low' && (
        <Sparkles
          count={qualityPreset === 'ultra' ? 48 : 30}
          scale={[dims.width - 0.8, 6.0, dims.length - 1.2]}
          position={[0, 3.2, 0.3]}
          size={qualityPreset === 'ultra' ? 2.1 : 1.6}
          speed={0.2}
          opacity={timeOfDay === 'evening' ? 0.5 : 0.34}
          color={timeOfDay === 'evening' ? '#FFD596' : '#FFF7E4'}
        />
      )}

      <ShopShell />
      <BuildingExterior />
      <StreetNeighborhood />
      <ShopFurnitureLayer />
      <ShopInteriorDecor />
      <ShopPets />
      <CozyShopVfx />
      <DimensionRuler />
      <CameraRig />
      {enableBloom && <PostProcessingRig />}
    </PerformanceMonitor>
  );
}
