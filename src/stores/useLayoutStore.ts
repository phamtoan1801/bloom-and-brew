import { create } from 'zustand';
import { localShopRepository } from '../data/repository';
import type { ColliderBox, LayoutPreset } from '../data/types';

interface LayoutState {
  activeLayoutId: string;
  activeLayout: LayoutPreset;
  colliders: ColliderBox[];
  estimatedCostVnd: number;
  setActiveLayout: (layoutId: string) => void;
}

const initialLayoutId = 'layout_a';

export const useLayoutStore = create<LayoutState>((set) => ({
  activeLayoutId: initialLayoutId,
  activeLayout: localShopRepository.getLayoutById(initialLayoutId),
  colliders: localShopRepository.computeLayoutColliders(initialLayoutId),
  estimatedCostVnd: localShopRepository.computeLayoutEstimatedCost(initialLayoutId),
  setActiveLayout: (layoutId) => {
    const layout = localShopRepository.getLayoutById(layoutId);
    set({
      activeLayoutId: layout.id,
      activeLayout: layout,
      colliders: localShopRepository.computeLayoutColliders(layout.id),
      estimatedCostVnd: localShopRepository.computeLayoutEstimatedCost(layout.id),
    });
  },
}));
