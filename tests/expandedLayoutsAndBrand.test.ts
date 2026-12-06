import { describe, expect, it } from 'vitest';
import { getEffectiveShopDimensions } from '../src/config/shopDimensions';
import { localShopRepository } from '../src/data/repository';

describe('Expanded spacious layouts & real photography metadata', () => {
  it('assigns a local real photograph URL to every flower and menu item', () => {
    const flowers = localShopRepository.getFlowers();
    expect(flowers.length).toBeGreaterThanOrEqual(6);
    for (const f of flowers) {
      expect(f.imageUrl).toBeDefined();
      expect(f.imageUrl.startsWith('/images/flowers/')).toBe(true);
    }

    const menu = localShopRepository.getMenu();
    expect(menu.length).toBeGreaterThanOrEqual(9);
    for (const m of menu) {
      expect(m.imageUrl).toBeDefined();
      expect(m.imageUrl.startsWith('/images/menu/')).toBe(true);
    }
  });

  it('provides 4 progressive spacious layouts up to 168 m2 flagship villa with valid bounds', () => {
    const layouts = localShopRepository.getLayouts();
    expect(layouts.map((l) => l.id)).toEqual(['layout_a', 'layout_b', 'layout_c', 'layout_d']);

    const areas = layouts.map((l) => {
      const dims = getEffectiveShopDimensions(l);
      return Math.round(dims.width * dims.length);
    });

    // Progressive expansion from cozy ~79m2 up to spacious ~168m2 flagship
    expect(areas[0]).toBeGreaterThanOrEqual(75);
    expect(areas[1]).toBeGreaterThan(areas[0]);
    expect(areas[2]).toBeGreaterThanOrEqual(125);
    expect(areas[3]).toBeGreaterThanOrEqual(160);

    for (const layout of layouts) {
      const dims = getEffectiveShopDimensions(layout);
      const colliders = localShopRepository.computeLayoutColliders(layout.id);
      expect(colliders.length).toBe(layout.items.length);

      for (const box of colliders) {
        expect(Math.abs(box.x) + box.width / 2).toBeLessThanOrEqual(dims.width / 2 + 0.15);
        expect(Math.abs(box.z) + box.depth / 2).toBeLessThanOrEqual(dims.length / 2 + 0.15);
      }
    }
  });
});
