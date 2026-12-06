import { create } from 'zustand';
import type { SpatialZone } from '../data/types';

export type MusicTrackId = 'acoustic_morning' | 'jazz_lofi' | 'evening_waltz';

interface AudioState {
  enabled: boolean;
  userMuted: boolean;
  masterVolume: number;
  bgmVolume: number;
  ambientVolume: number;
  sfxVolume: number;
  uiVolume: number;
  musicTrack: MusicTrackId;
  currentZone: SpatialZone;
  setEnabled: (enabled: boolean) => void;
  setUserMuted: (userMuted: boolean) => void;
  toggleEnabled: () => void;
  setMasterVolume: (v: number) => void;
  setBgmVolume: (v: number) => void;
  setAmbientVolume: (v: number) => void;
  setSfxVolume: (v: number) => void;
  setUiVolume: (v: number) => void;
  setMusicTrack: (track: MusicTrackId) => void;
  setCurrentZone: (zone: SpatialZone) => void;
}

export function shouldAutoStart3DAudio(state: {
  enabled: boolean;
  userMuted: boolean;
}): boolean {
  return !state.enabled && !state.userMuted;
}

export const useAudioStore = create<AudioState>((set) => ({
  enabled: false,
  userMuted: false,
  masterVolume: 0.95,
  bgmVolume: 0.78,
  ambientVolume: 0.72,
  sfxVolume: 0.88,
  uiVolume: 0.78,
  musicTrack: 'jazz_lofi',
  currentZone: 'floor1',
  setEnabled: (enabled) => set({ enabled }),
  setUserMuted: (userMuted) => set({ userMuted }),
  toggleEnabled: () =>
    set((s) => ({ enabled: !s.enabled, userMuted: s.enabled })),
  setMasterVolume: (masterVolume) => set({ masterVolume }),
  setBgmVolume: (bgmVolume) => set({ bgmVolume }),
  setAmbientVolume: (ambientVolume) => set({ ambientVolume }),
  setSfxVolume: (sfxVolume) => set({ sfxVolume }),
  setUiVolume: (uiVolume) => set({ uiVolume }),
  setMusicTrack: (musicTrack) => set({ musicTrack }),
  setCurrentZone: (currentZone) => set({ currentZone }),
}));
