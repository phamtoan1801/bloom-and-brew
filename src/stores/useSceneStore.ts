import { create } from 'zustand';
import type { TimeOfDay } from '../config/lightingPresets';
import type { ChairStyle, ThemeId } from '../config/themes';
import type { Tour2DSceneId } from '../config/tour2dScenes';
import type { ViewFloorFilter } from '../data/types';
import type { DeviceTier } from '../engine/deviceTier';

export type RenderMode = '3d' | '2d';
export type WeatherMode = 'clear' | 'petals' | 'rain';

interface SceneState {
  renderMode: RenderMode;
  fallbackReason: string | null;
  deviceTier: DeviceTier;
  dpr: number;
  timeOfDay: TimeOfDay;
  weather: WeatherMode;
  themeId: ThemeId;
  wallColorOverride: string | null;
  chairStyle: ChairStyle;
  viewFloor: ViewFloorFilter;
  showDimensions: boolean;
  isSceneReady: boolean;
  loadProgress: number;
  showWelcomeOverlay: boolean;
  activeTour2DSceneId: Tour2DSceneId;
  setRenderMode: (mode: RenderMode, reason?: string | null) => void;
  setActiveTour2DSceneId: (sceneId: Tour2DSceneId) => void;
  setDeviceTier: (tier: DeviceTier, dpr: number) => void;
  setDpr: (dpr: number) => void;
  setTimeOfDay: (time: TimeOfDay) => void;
  setWeather: (weather: WeatherMode) => void;
  setThemeId: (themeId: ThemeId) => void;
  setWallColorOverride: (hex: string | null) => void;
  setChairStyle: (style: ChairStyle) => void;
  setViewFloor: (viewFloor: ViewFloorFilter) => void;
  toggleDimensions: () => void;
  setSceneReady: (ready: boolean) => void;
  setLoadProgress: (progress: number) => void;
  dismissWelcome: () => void;
}

export const useSceneStore = create<SceneState>((set) => ({
  renderMode: '2d',
  fallbackReason: null,
  deviceTier: 'mid',
  dpr: 1.25,
  timeOfDay: 'morning',
  weather: 'petals',
  themeId: 'pastel',
  wallColorOverride: null,
  chairStyle: 'wood_round',
  viewFloor: 'all',
  showDimensions: false,
  isSceneReady: false,
  loadProgress: 0,
  showWelcomeOverlay: false,
  activeTour2DSceneId: 'facade',
  setRenderMode: (renderMode, reason = null) =>
    set({ renderMode, fallbackReason: reason, showWelcomeOverlay: false }),
  setActiveTour2DSceneId: (activeTour2DSceneId) => set({ activeTour2DSceneId }),
  setDeviceTier: (deviceTier, dpr) => set({ deviceTier, dpr }),
  setDpr: (dpr) => set({ dpr }),
  setTimeOfDay: (timeOfDay) => set({ timeOfDay }),
  setWeather: (weather) => set({ weather }),
  setThemeId: (themeId) => set({ themeId, wallColorOverride: null }),
  setWallColorOverride: (wallColorOverride) => set({ wallColorOverride }),
  setChairStyle: (chairStyle) => set({ chairStyle }),
  setViewFloor: (viewFloor) => set({ viewFloor }),
  toggleDimensions: () => set((s) => ({ showDimensions: !s.showDimensions })),
  setSceneReady: (isSceneReady) => set({ isSceneReady, loadProgress: isSceneReady ? 100 : 0 }),
  setLoadProgress: (loadProgress) => set({ loadProgress }),
  dismissWelcome: () => set({ showWelcomeOverlay: false }),
}));
