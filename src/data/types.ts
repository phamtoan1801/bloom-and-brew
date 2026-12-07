import type { ThemeId } from '../config/themes';

export type FlowerSpecies =
  | 'rose'
  | 'sunflower'
  | 'tulip'
  | 'daisy'
  | 'lavender'
  | 'hydrangea';

export interface FlowerItem {
  id: string;
  slug: string;
  species: FlowerSpecies;
  nameVi: string;
  meaningVi: string;
  pricePerStemVnd: number;
  bouquetPriceVnd: number;
  seasonVi: string;
  careTipsVi: string;
  colorHex: string;
  secondaryHex: string;
  imageUrl: string;
  shelfPosition: [number, number, number];
  inStock: boolean;
}

export type MenuCategory = 'coffee' | 'tea' | 'pastry';

export interface MenuItem {
  id: string;
  category: MenuCategory;
  nameVi: string;
  descriptionVi: string;
  priceVnd: number;
  isSignature?: boolean;
  accentColor: string;
  imageUrl: string;
  tags: string[];
}

export type FurnitureKind =
  | 'flower_shelf'
  | 'flower_fridge'
  | 'workbench'
  | 'coffee_bar'
  | 'table_round'
  | 'table_square'
  | 'bookshelf'
  | 'armchair'
  | 'sofa_lounge';

export interface ColliderBox {
  id: string;
  label: string;
  x: number;
  z: number;
  width: number;
  depth: number;
}

export interface FurnitureCatalogItem {
  id: string;
  kind: FurnitureKind;
  nameVi: string;
  zone: 'flower' | 'cafe';
  dimensionsM: { w: number; d: number; h: number };
  estimatedCostVnd: number;
  seats?: number;
}

export interface LayoutFurniturePlacement {
  instanceId: string;
  catalogId: string;
  labelVi: string;
  floor?: 1 | 2;
  position: [number, number, number];
  rotationY: number;
  zone: 'flower' | 'cafe';
  hotspotType?: 'bar' | 'table' | 'workbench' | 'fridge';
  photoAngle?: {
    position: [number, number, number];
    lookAt: [number, number, number];
  };
}

export interface LayoutDimensionsSpec {
  width: number;
  length: number;
  height: number;
}

export interface LayoutPreset {
  id: string;
  nameVi: string;
  subtitleVi: string;
  defaultTheme: ThemeId;
  capacitySeats: number;
  dimensionsM?: LayoutDimensionsSpec;
  items: LayoutFurniturePlacement[];
}

export type ActivePanelType =
  | 'none'
  | 'inspector'
  | 'style'
  | 'bouquet'
  | 'brand'
  | 'settings'
  | 'cart'
  | 'love-letter';

export type SpatialZone = 'street' | 'floor1' | 'stairs' | 'floor2' | 'balcony';

export type ViewFloorFilter = 'all' | 'floor1' | 'floor2';

export type HotspotSelection =
  | { kind: 'flower'; flowerId: string; titleVi: string }
  | { kind: 'bar'; titleVi: string }
  | {
      kind: 'table';
      instanceId: string;
      titleVi: string;
      seats: number;
      photoAngle?: { position: [number, number, number]; lookAt: [number, number, number] };
    }
  | { kind: 'workbench'; titleVi: string }
  | { kind: 'fridge'; titleVi: string };
