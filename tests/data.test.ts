import { describe, expect, it } from 'vitest';
import { SHOP_DIMENSIONS } from '../src/config/shopDimensions';
import { localShopRepository } from '../src/data/repository';

describe('Shop data & repository integrity', () => {
  it('contains valid Vietnamese flowers with positive prices inside shop bounds', () => {
    const flowers = localShopRepository.getFlowers();
    expect(flowers.length).toBeGreaterThanOrEqual(6);

    for (const f of flowers) {
      expect(f.nameVi.length).toBeGreaterThan(2);
      expect(f.meaningVi.length).toBeGreaterThan(10);
      expect(f.pricePerStemVnd).toBeGreaterThan(0);
      expect(f.bouquetPriceVnd).toBeGreaterThan(f.pricePerStemVnd);
      expect(Math.abs(f.shelfPosition[0])).toBeLessThanOrEqual(SHOP_DIMENSIONS.width / 2);
      expect(Math.abs(f.shelfPosition[2])).toBeLessThanOrEqual(SHOP_DIMENSIONS.length / 2);
    }
  });

  it('contains menu items across coffee, tea, and pastry categories', () => {
    const menu = localShopRepository.getMenu();
    const categories = new Set(menu.map((m) => m.category));
    expect(categories.has('coffee')).toBe(true);
    expect(categories.has('tea')).toBe(true);
    expect(categories.has('pastry')).toBe(true);
    for (const item of menu) {
      expect(item.priceVnd).toBeGreaterThanOrEqual(20000);
    }
  });

  it('computes valid colliders and estimated cost for every layout preset', () => {
    const layouts = localShopRepository.getLayouts();
    expect(layouts.length).toBeGreaterThanOrEqual(2);

    for (const layout of layouts) {
      const colliders = localShopRepository.computeLayoutColliders(layout.id);
      const cost = localShopRepository.computeLayoutEstimatedCost(layout.id);
      expect(colliders.length).toBe(layout.items.length);
      expect(cost).toBeGreaterThan(50_000_000);

      for (const box of colliders) {
        expect(Math.abs(box.x)).toBeLessThanOrEqual(SHOP_DIMENSIONS.width / 2);
        expect(Math.abs(box.z)).toBeLessThanOrEqual(SHOP_DIMENSIONS.length / 2);
      }
    }
  });
});
