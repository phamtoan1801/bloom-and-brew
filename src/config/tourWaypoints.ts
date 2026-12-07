import { getEffectiveShopDimensions } from './shopDimensions';
import type { LayoutPreset } from '../data/types';
import { FLOOR2_ELEVATION, getStaircaseSpec } from '../engine/spatialNavigation';

export interface TourWaypoint {
  id: string;
  titleVi: string;
  subtitleVi: string;
  descriptionVi: string;
  position: [number, number, number];
  lookAt: [number, number, number];
  zone: 'street' | 'entrance' | 'flower' | 'cafe' | 'balcony' | 'overview';
}

export function getWaypointsForLayout(layout?: LayoutPreset | null): TourWaypoint[] {
  const dims = getEffectiveShopDimensions(layout);
  const { width: W, length: L } = dims;
  const halfW = W / 2;
  const halfL = L / 2;
  const area = Math.round(W * L);
  const stairs = getStaircaseSpec(dims);
  const stairX = (stairs.minX + stairs.maxX) / 2;

  return [
    {
      id: 'street_facade',
      titleVi: 'Con Phố Hoa & Mặt Tiền 2 Tầng',
      subtitleVi: `Đại lộ Bloom & Brew (${area} m² × 2 tầng)`,
      descriptionVi:
        'Ngắm trọn mặt tiền 2 tầng có mái ngói, mái hiên sọc hồng kem, ban công đầy hoa, xe đạp hoa và đại lộ rộng rãi cùng các cửa hiệu hàng xóm.',
      position: [1.5, 2.55, halfL + 9.2],
      lookAt: [0, 3.0, halfL + 0.2],
      zone: 'street',
    },
    {
      id: 'flower_shelves',
      titleVi: 'Tầng 1 — Kệ Hoa Tươi Đà Lạt',
      subtitleVi: 'Bước qua chuông cửa vào thế giới hoa',
      descriptionVi:
        'Kệ gỗ sồi 4 tầng trưng bày hoa hồng kem dâu, tulip cam đào, hướng dương, cúc họa mi, bó giấy kraft và oải hương. Chạm từng bình để xem ảnh thật.',
      position: [0.05, 1.58, halfL * 0.34],
      lookAt: [-halfW + 0.65, 1.15, halfL * 0.32],
      zone: 'flower',
    },
    {
      id: 'florist_workbench',
      titleVi: 'Tầng 1 — Bàn Cắm Hoa & Tủ Mát 4–6°C',
      subtitleVi: 'Góc sáng tạo bó hoa thủ công',
      descriptionVi:
        'Nơi tự tay phối bó hoa giấy Hàn Quốc và tủ kính giữ hoa tươi lâu. Chạm vào bàn để mở Studio Tự Cắm Bó Hoa 3D!',
      position: [0.25, 1.62, 0.2],
      lookAt: [-halfW * 0.65, 1.05, -halfL * 0.35],
      zone: 'flower',
    },
    {
      id: 'coffee_order_bar',
      titleVi: 'Tầng 1 — Quầy Gọi Cafe & Bánh Ngọt',
      subtitleVi: 'Order đồ uống ngay sảnh tầng dưới',
      descriptionVi:
        'Quầy đá Terrazzo với máy pha espresso 2 họng và tủ kính bánh croissant bơ Pháp. Gọi Rose Latte rồi mang lên lầu 2 thưởng thức nhé!',
      position: [0.05, 1.56, halfL * 0.36],
      lookAt: [halfW - 0.85, 1.32, halfL * 0.30],
      zone: 'cafe',
    },
    {
      id: 'staircase_up',
      titleVi: 'Cầu Thang Gỗ Kính Lên Lầu 2',
      subtitleVi: 'Lối dẫn lên không gian cà phê yên tĩnh',
      descriptionVi:
        'Cầu thang gỗ sồi kèm lan can kính cường lực dẫn thẳng lên tầng trên. Bạn có thể tự đi bộ lên hoặc bấm nút Lầu 2.',
      position: [stairX - 0.8, 1.75, stairs.startZ + 1.35],
      lookAt: [stairX, 2.35, stairs.endZ],
      zone: 'cafe',
    },
    {
      id: 'floor2_lounge',
      titleVi: 'Tầng 2 — Không Gian Cafe & Thư Viện Sách',
      subtitleVi: 'Ngồi thưởng thức trà bánh & ngắm phố qua cửa kính',
      descriptionVi:
        'Tầng trên là không gian cafe ấm cúng với sofa linen êm ái, bàn gỗ nhóm, kệ sách và những khung ảnh thật của tiệm.',
      position: [0.15, FLOOR2_ELEVATION + 1.58, 0.85],
      lookAt: [-1.15, FLOOR2_ELEVATION + 1.05, -3.2],
      zone: 'cafe',
    },
    {
      id: 'floor2_balcony',
      titleVi: 'Tầng 2 — Ban Công Lãng Mạn Ngắm Phố',
      subtitleVi: 'Góc hẹn hò đón nắng sớm & ánh đèn phố buổi tối',
      descriptionVi:
        'Bước ra ban công tầng 2 rực rỡ bồn hoa hồng & cẩm tú cầu để ngắm trọn đại lộ, hàng cây anh đào và chiếc xe cafe cổ đi ngang.',
      position: [0, FLOOR2_ELEVATION + 1.58, halfL + 0.65],
      lookAt: [0, 2.5, halfL + 7.5],
      zone: 'balcony',
    },
    {
      id: 'overview_cutaway',
      titleVi: `Tổng Thể 2 Tầng (${area} m² × 2)`,
      subtitleVi: 'Mô hình cắt mái Diorama toàn tiệm & con phố',
      descriptionVi:
        'Quan sát bố cục cả 2 tầng và con phố xung quanh. Dùng bộ lọc "Chỉ Tầng 1" hoặc "Cả 2 tầng" để xem rõ từng khu vực!',
      position: [0.5, Math.max(W, L) * 1.05, Math.max(W, L) * 1.05],
      lookAt: [0, 2.2, 1.5],
      zone: 'overview',
    },
  ];
}

export const TOUR_WAYPOINTS: TourWaypoint[] = getWaypointsForLayout(null);
