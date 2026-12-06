import flowersRaw from './flowers.json';
import menuRaw from './menu.json';
import furnitureRaw from './furniture.json';
import layoutsRaw from './layouts.json';
import type {
  ColliderBox,
  FlowerItem,
  FurnitureCatalogItem,
  LayoutPreset,
  MenuItem,
} from './types';

export interface ShopRepository {
  getFlowers(): FlowerItem[];
  getFlowerById(id: string): FlowerItem | undefined;
  getMenu(): MenuItem[];
  getFurnitureCatalog(): FurnitureCatalogItem[];
  getFurnitureById(id: string): FurnitureCatalogItem | undefined;
  getLayouts(): LayoutPreset[];
  getLayoutById(id: string): LayoutPreset;
  computeLayoutColliders(layoutId: string, floor?: 1 | 2): ColliderBox[];
  computeLayoutEstimatedCost(layoutId: string): number;
}

const flowers = flowersRaw as FlowerItem[];
const menu = menuRaw as MenuItem[];
const furnitureCatalog = furnitureRaw as FurnitureCatalogItem[];
const layouts = layoutsRaw as LayoutPreset[];

const furnitureMap = new Map(furnitureCatalog.map((item) => [item.id, item]));

export const localShopRepository: ShopRepository = {
  getFlowers: () => flowers,
  getFlowerById: (id: string) => flowers.find((f) => f.id === id),
  getMenu: () => menu,
  getFurnitureCatalog: () => furnitureCatalog,
  getFurnitureById: (id: string) => furnitureMap.get(id),
  getLayouts: () => layouts,
  getLayoutById: (id: string) => layouts.find((l) => l.id === id) ?? layouts[0],
  computeLayoutColliders: (layoutId: string, floor?: 1 | 2) => {
    const layout = localShopRepository.getLayoutById(layoutId);
    const colliders: ColliderBox[] = [];
    for (const item of layout.items) {
      if (floor !== undefined && (item.floor ?? 1) !== floor) continue;
      const cat = furnitureMap.get(item.catalogId);
      if (!cat) continue;
      const cos = Math.abs(Math.cos(item.rotationY));
      const sin = Math.abs(Math.sin(item.rotationY));
      const width = cat.dimensionsM.w * cos + cat.dimensionsM.d * sin;
      const depth = cat.dimensionsM.w * sin + cat.dimensionsM.d * cos;
      colliders.push({
        id: item.instanceId,
        label: item.labelVi,
        x: item.position[0],
        z: item.position[2],
        width,
        depth,
      });
    }
    return colliders;
  },
  computeLayoutEstimatedCost: (layoutId: string) => {
    const layout = localShopRepository.getLayoutById(layoutId);
    return layout.items.reduce((sum, item) => {
      const cat = furnitureMap.get(item.catalogId);
      return sum + (cat?.estimatedCostVnd ?? 0);
    }, 0);
  },
};

export function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN').format(amount) + ' đ';
}
