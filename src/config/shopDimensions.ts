import type { LayoutPreset } from '../data/types';

export interface ShopDimensions {
  width: number; // X axis in meters (-width/2 to +width/2)
  length: number; // Z axis in meters (-length/2 to +length/2)
  height: number; // Y axis ceiling height in meters
  wallThickness: number;
  entranceZ: number;
  walkableMargin: number;
  zones: {
    flower: { label: string; minX: number; maxX: number; minZ: number; maxZ: number };
    cafe: { label: string; minX: number; maxX: number; minZ: number; maxZ: number };
  };
}

export function buildShopDimensions(width: number, length: number, height = 3.5): ShopDimensions {
  return {
    width,
    length,
    height,
    wallThickness: 0.16,
    entranceZ: length / 2,
    walkableMargin: 0.35,
    zones: {
      flower: {
        label: 'Khu Hoa Tươi & Workshop',
        minX: -width / 2,
        maxX: -0.2,
        minZ: -length / 2,
        maxZ: length / 2 - 0.5,
      },
      cafe: {
        label: 'Khu Cafe & Đọc Sách',
        minX: 0.2,
        maxX: width / 2,
        minZ: -length / 2,
        maxZ: length / 2 - 0.5,
      },
    },
  };
}

export function getEffectiveShopDimensions(layout?: LayoutPreset | null): ShopDimensions {
  if (layout?.dimensionsM) {
    return buildShopDimensions(
      layout.dimensionsM.width,
      layout.dimensionsM.length,
      layout.dimensionsM.height,
    );
  }
  return buildShopDimensions(7.2, 11.0, 3.5);
}

// Maximum flagship architectural envelope (supports all layouts A..D)
export const SHOP_DIMENSIONS: ShopDimensions = buildShopDimensions(11.2, 15.0, 3.8);

export const SHOP_CONTACT = {
  shopName: 'Bloom & Brew',
  tagline: 'Hoa Tươi Đà Lạt & Cà Phê Thủ Công',
  founderName: 'Đặng Việt Nhơn',
  giftFromName: 'Lưu Phạm Toàn',
  giftNote: 'Món quà nhỏ từ Lưu Phạm Toàn — Mong tiệm hoa của Đặng Việt Nhơn luôn rực rỡ mỗi ngày 🌸',
  zaloPhone: '0824596459',
  zaloUrl: 'https://zalo.me/0824596459',
  messengerUrl: 'https://m.me/bloomandbrew.vn',
  address: '24 Trương Văn Thành, Phường Tăng Nhơn Phú, TP. Hồ Chí Minh',
  googleMapsUrl:
    'https://maps.google.com/?q=24+Truong+Van+Thanh,+Phuong+Tang+Nhon+Phu,+TP.+Ho+Chi+Minh',
  openHours: '07:30 – 21:30 hằng ngày',
};
