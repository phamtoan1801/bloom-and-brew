import { create } from 'zustand';
import type { ActivePanelType, HotspotSelection } from '../data/types';

export type ActivePanel = ActivePanelType;

interface InteractionState {
  selectedHotspot: HotspotSelection | null;
  activePanel: ActivePanel;
  toastMessage: string | null;
  selectHotspot: (selection: HotspotSelection) => void;
  openPanel: (panel: ActivePanel) => void;
  closePanels: () => void;
  showToast: (message: string) => void;
  clearToast: () => void;
}

export const useInteractionStore = create<InteractionState>((set) => ({
  selectedHotspot: null,
  activePanel: 'none',
  toastMessage: null,
  selectHotspot: (selectedHotspot) => set({ selectedHotspot, activePanel: 'inspector' }),
  openPanel: (activePanel) =>
    set((s) => ({
      activePanel: s.activePanel === activePanel ? 'none' : activePanel,
    })),
  closePanels: () => set({ activePanel: 'none', selectedHotspot: null }),
  showToast: (toastMessage) => set({ toastMessage }),
  clearToast: () => set({ toastMessage: null }),
}));
