import { create } from 'zustand';

export interface VfxBurstEvent {
  id: number;
  position: [number, number, number];
  color: string;
}

interface VfxState {
  lastBurst: VfxBurstEvent | null;
  triggerBurst: (position: [number, number, number], color?: string) => void;
}

let burstSeq = 1;

export const useVfxStore = create<VfxState>((set) => ({
  lastBurst: null,
  triggerBurst: (position, color = '#FFD28A') =>
    set({
      lastBurst: {
        id: burstSeq++,
        position,
        color,
      },
    }),
}));
