import { describe, expect, it } from 'vitest';
import { computeBouquetStemLayout } from '../src/engine/bouquetLayout';
import { buildBouquetShareUrl, parseBouquetShareUrl } from '../src/engine/bouquetShare';

describe('Bouquet phyllotaxis layout engine', () => {
  it('returns empty array for 0 stems', () => {
    expect(computeBouquetStemLayout(0)).toEqual([]);
  });

  it('places 1..15 stems without overlapping head centers', () => {
    const layout = computeBouquetStemLayout(15);
    expect(layout).toHaveLength(15);

    for (let i = 0; i < layout.length; i++) {
      for (let j = i + 1; j < layout.length; j++) {
        const a = layout[i].headPosition;
        const b = layout[j].headPosition;
        const dist = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
        expect(dist).toBeGreaterThan(0.055);
      }
    }
  });

  it('round-trips shared bouquet URLs and clamps stems to 15 while ignoring unknown IDs', () => {
    const url = buildBouquetShareUrl(
      'https://bloombrew.vn/',
      [
        { flowerId: 'flower_rose_pastel' },
        { flowerId: 'flower_rose_pastel' },
        { flowerId: 'flower_sunflower' },
      ],
      'kraft_warm',
      'Chúc mừng sinh nhật!',
    );
    const parsed = parseBouquetShareUrl(new URL(url).search);
    expect(parsed).toEqual({
      items: [
        { flowerId: 'flower_rose_pastel', count: 2 },
        { flowerId: 'flower_sunflower', count: 1 },
      ],
      wrapId: 'kraft_warm',
      cardNote: 'Chúc mừng sinh nhật!',
    });

    const capped = parseBouquetShareUrl('?bouquet=1&stems=unknown_id:5,flower_rose_pastel:20');
    expect(capped?.items).toEqual([{ flowerId: 'flower_rose_pastel', count: 15 }]);
    expect(parseBouquetShareUrl('?foo=bar')).toBeNull();
  });
});
