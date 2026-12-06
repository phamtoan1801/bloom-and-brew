import { useMemo } from 'react';
import { localShopRepository } from '../../data/repository';
import { useLayoutStore } from '../../stores/useLayoutStore';
import { useNavigationStore } from '../../stores/useNavigationStore';
import { useSceneStore } from '../../stores/useSceneStore';
import { InstancedShelfBlooms, type InstancedBouquetSpec } from './FlowerMesh';
import { CoffeeBarModel } from './furniture/CafeBarModels';
import { FlowerFridgeModel, FlowerShelfModel, WorkbenchModel } from './furniture/FlowerZoneModels';
import { BookshelfModel, CafeTableModel, InstancedCafeChairs, LoungeSeatingModel, type ChairInstanceSpec } from './furniture/SeatingModels';

export function ShopFurnitureLayer() {
  const activeLayout = useLayoutStore((s) => s.activeLayout);
  const viewFloor = useSceneStore((s) => s.viewFloor);
  const navMode = useNavigationStore((s) => s.mode);
  const hideFloor2 = navMode === 'overview' && viewFloor === 'floor1';

  // Batch every cafe tabletop bud vase flower & cafe chair globally!
  const { tabletopBouquets, chairPlacements } = useMemo(() => {
    const bouquets: InstancedBouquetSpec[] = [];
    const chairs: ChairInstanceSpec[] = [];

    for (const placement of activeLayout.items) {
      if (hideFloor2 && (placement.floor ?? 1) === 2) continue;
      const cat = localShopRepository.getFurnitureById(placement.catalogId);
      if (!cat || (cat.kind !== 'table_round' && cat.kind !== 'table_square')) continue;

      const cos = Math.cos(placement.rotationY);
      const sin = Math.sin(placement.rotationY);
      const toWorld = (lx: number, ly: number, lz: number): [number, number, number] => [
        placement.position[0] + lx * cos + lz * sin,
        placement.position[1] + ly,
        placement.position[2] - lx * sin + lz * cos,
      ];

      bouquets.push({
        position: toWorld(-0.06, 0.785, -0.05),
        colorHex: '#E88B9C',
        secondaryHex: '#F9D6DC',
        species: 'rose',
        scale: 0.45,
      });

      const localChairs: ReadonlyArray<[number, number, number]> =
        cat.kind === 'table_square'
          ? [
              [-0.28, -0.58, 0],
              [0.28, -0.58, 0],
              [-0.28, 0.58, Math.PI],
              [0.28, 0.58, Math.PI],
            ]
          : [
              [-0.56, 0, Math.PI / 2],
              [0.56, 0, -Math.PI / 2],
            ];

      for (const [cx, cz, cRot] of localChairs) {
        chairs.push({
          position: toWorld(cx, 0, cz),
          rotationY: placement.rotationY + cRot,
        });
      }
    }
    return { tabletopBouquets: bouquets, chairPlacements: chairs };
  }, [activeLayout.items, hideFloor2]);

  return (
    <group name="ShopFurnitureLayer">
      {activeLayout.items.map((placement) => {
        if (hideFloor2 && (placement.floor ?? 1) === 2) return null;
        const cat = localShopRepository.getFurnitureById(placement.catalogId);
        if (!cat) return null;

        switch (cat.kind) {
          case 'flower_shelf':
            return <FlowerShelfModel key={placement.instanceId} placement={placement} />;
          case 'flower_fridge':
            return <FlowerFridgeModel key={placement.instanceId} placement={placement} />;
          case 'workbench':
            return <WorkbenchModel key={placement.instanceId} placement={placement} />;
          case 'coffee_bar':
            return <CoffeeBarModel key={placement.instanceId} placement={placement} />;
          case 'table_round':
            return <CafeTableModel key={placement.instanceId} placement={placement} isSquare={false} />;
          case 'table_square':
            return <CafeTableModel key={placement.instanceId} placement={placement} isSquare={true} />;
          case 'bookshelf':
            return <BookshelfModel key={placement.instanceId} placement={placement} />;
          case 'armchair':
            return <LoungeSeatingModel key={placement.instanceId} placement={placement} isSofa={false} />;
          case 'sofa_lounge':
            return <LoungeSeatingModel key={placement.instanceId} placement={placement} isSofa={true} />;
          default:
            return null;
        }
      })}

      <InstancedShelfBlooms bouquets={tabletopBouquets} />
      <InstancedCafeChairs chairs={chairPlacements} />
    </group>
  );
}
