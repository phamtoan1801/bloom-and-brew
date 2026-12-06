import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type { DeviceTier } from '../engine/deviceTier';

export type QualityPreset = 'low' | 'mid' | 'high' | 'ultra';

export interface GameConfigState {
  hasUserCustomized: boolean;
  qualityPreset: QualityPreset;
  dprCap: number;
  shadowsEnabled: boolean;
  vfxEnabled: boolean;
  bloomEnabled: boolean;
  adaptiveDpr: boolean;
  reducedMotion: boolean;
  showPerfHud: boolean;
  fov: number;
  walkSpeed: number;
  mouseSensitivity: number;
  headBobEnabled: boolean;
  initFromCapability: (tier: DeviceTier, isMobile: boolean) => void;
  applyQualityPreset: (preset: QualityPreset) => void;
  setDprCap: (dpr: number) => void;
  setShadowsEnabled: (enabled: boolean) => void;
  setVfxEnabled: (enabled: boolean) => void;
  setBloomEnabled: (enabled: boolean) => void;
  setAdaptiveDpr: (enabled: boolean) => void;
  setReducedMotion: (reduced: boolean) => void;
  setShowPerfHud: (show: boolean) => void;
  setFov: (fov: number) => void;
  setWalkSpeed: (speed: number) => void;
  setMouseSensitivity: (sens: number) => void;
  setHeadBobEnabled: (enabled: boolean) => void;
  resetDefaults: () => void;
}

const memoryStorage: StateStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

const safeStorage = createJSONStorage(() =>
  typeof window !== 'undefined' && window.localStorage ? window.localStorage : memoryStorage,
);

const PRESET_VALUES: Record<
  QualityPreset,
  { dprCap: number; shadowsEnabled: boolean; vfxEnabled: boolean; bloomEnabled: boolean }
> = {
  low: { dprCap: 1.0, shadowsEnabled: false, vfxEnabled: false, bloomEnabled: false },
  mid: { dprCap: 1.25, shadowsEnabled: false, vfxEnabled: true, bloomEnabled: false },
  high: { dprCap: 1.5, shadowsEnabled: true, vfxEnabled: true, bloomEnabled: true },
  ultra: { dprCap: 2.0, shadowsEnabled: true, vfxEnabled: true, bloomEnabled: true },
};

export const useGameConfigStore = create<GameConfigState>()(
  persist(
    (set, get) => ({
      hasUserCustomized: false,
      qualityPreset: 'high',
      dprCap: 1.5,
      shadowsEnabled: true,
      vfxEnabled: true,
      bloomEnabled: true,
      adaptiveDpr: true,
      reducedMotion: false,
      showPerfHud: false,
      fov: 56,
      walkSpeed: 2.6,
      mouseSensitivity: 1.0,
      headBobEnabled: true,

      initFromCapability: (tier, isMobile) => {
        if (get().hasUserCustomized) return;
        const preset: QualityPreset =
          tier === 'low' ? 'low' : isMobile || tier === 'mid' ? 'mid' : 'high';
        set({
          qualityPreset: preset,
          ...PRESET_VALUES[preset],
        });
      },
      applyQualityPreset: (qualityPreset) =>
        set({
          hasUserCustomized: true,
          qualityPreset,
          ...PRESET_VALUES[qualityPreset],
        }),
      setDprCap: (dprCap) => set({ hasUserCustomized: true, dprCap }),
      setShadowsEnabled: (shadowsEnabled) => set({ hasUserCustomized: true, shadowsEnabled }),
      setVfxEnabled: (vfxEnabled) => set({ hasUserCustomized: true, vfxEnabled }),
      setBloomEnabled: (bloomEnabled) => set({ hasUserCustomized: true, bloomEnabled }),
      setAdaptiveDpr: (adaptiveDpr) => set({ hasUserCustomized: true, adaptiveDpr }),
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      setShowPerfHud: (showPerfHud) => set({ showPerfHud }),
      setFov: (fov) => set({ fov }),
      setWalkSpeed: (walkSpeed) => set({ walkSpeed }),
      setMouseSensitivity: (mouseSensitivity) => set({ mouseSensitivity }),
      setHeadBobEnabled: (headBobEnabled) => set({ headBobEnabled }),
      resetDefaults: () =>
        set({
          hasUserCustomized: false,
          qualityPreset: 'high',
          dprCap: 1.5,
          shadowsEnabled: true,
          vfxEnabled: true,
          bloomEnabled: true,
          adaptiveDpr: true,
          reducedMotion: false,
          showPerfHud: false,
          fov: 56,
          walkSpeed: 2.6,
          mouseSensitivity: 1.0,
          headBobEnabled: true,
        }),
    }),
    {
      name: 'bloom-and-brew-game-config-v3',
      storage: safeStorage,
    },
  ),
);
