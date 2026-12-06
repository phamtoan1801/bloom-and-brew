import { describe, expect, it } from 'vitest';
import { localShopRepository } from '../src/data/repository';
import {
  buildCustomBouquetMessage,
  buildFlowerOrderMessage,
  buildTableBookingMessage,
  buildUnifiedCartMessage,
} from '../src/engine/zaloOrder';

describe('Zalo/Messenger Vietnamese order message builders', () => {
  it('formats flower order messages with Vietnamese name and formatted price', () => {
    const rose = localShopRepository.getFlowers()[0];
    const msg = buildFlowerOrderMessage(rose, 2);
    expect(msg).toContain(rose.nameVi);
    expect(msg).toContain('2 bó');
    expect(msg).toContain('640.000 đ');
  });

  it('formats table booking messages with seat count', () => {
    const msg = buildTableBookingMessage('Bàn Cửa Sổ #1', 2);
    expect(msg).toContain('Bàn Cửa Sổ #1');
    expect(msg).toContain('2 chỗ');
  });

  it('formats custom bouquet messages with note and total price', () => {
    const msg = buildCustomBouquetMessage(
      [{ nameVi: 'Hoa Hồng Kem Dâu', count: 5 }],
      'Giấy Kraft Vintage',
      'Chúc mừng sinh nhật!',
      200000,
    );
    expect(msg).toContain('Hoa Hồng Kem Dâu × 5 cành');
    expect(msg).toContain('Giấy Kraft Vintage');
    expect(msg).toContain('Chúc mừng sinh nhật!');
    expect(msg).toContain('200.000 đ');
  });

  it('formats unified cart orders with items, table booking, time, note, and grand total', () => {
    const msg = buildUnifiedCartMessage(
      [
        {
          id: 'flower:rose:M',
          kind: 'flower',
          titleVi: 'Hoa Hồng Kem Dâu',
          detailVi: 'Size M',
          unitPriceVnd: 430000,
          quantity: 1,
        },
        {
          id: 'menu:latte',
          kind: 'menu',
          titleVi: 'Rose Honey Latte',
          unitPriceVnd: 65000,
          quantity: 2,
        },
      ],
      { tableLabel: 'Bàn Ban Công Ngắm Phố', seats: 2 },
      '18:30 hôm nay',
      'Kèm nơ lụa kem',
    );
    expect(msg).toContain('Hoa Hồng Kem Dâu (Size M) × 1 = 430.000 đ');
    expect(msg).toContain('Rose Honey Latte × 2 = 130.000 đ');
    expect(msg).toContain('Bàn Ban Công Ngắm Phố (2 chỗ)');
    expect(msg).toContain('18:30 hôm nay');
    expect(msg).toContain('Kèm nơ lụa kem');
    expect(msg).toContain('560.000 đ');
  });
});
