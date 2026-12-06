import type { CSSProperties } from 'react';
import type { TimeOfDay } from './lightingPresets';
import type { SpatialZone } from '../data/types';

export type Tour2DSceneId =
  | 'facade'
  | 'flower-stand'
  | 'cafe-bar'
  | 'aisle-stairs'
  | 'lounge-floor2'
  | 'balcony';

export interface Tour2DHotspot {
  id: string;
  labelVi: string;
  sublabelVi?: string;
  /** Horizontal coordinate in % (0..100) relative to the locked 16:9 stage. */
  x: number;
  /** Vertical coordinate in % (0..100) relative to the locked 16:9 stage. */
  y: number;
  kind: 'navigate' | 'flower' | 'bar' | 'bouquet' | 'table';
  targetScene?: Tour2DSceneId;
  flowerId?: string;
  tableLabel?: string;
  seats?: number;
}

export interface Tour2DScene {
  id: Tour2DSceneId;
  titleVi: string;
  shortLabelVi: string;
  floorLabelVi: string;
  descriptionVi: string;
  zone: SpatialZone;
  morningImg: string;
  eveningImg: string;
  ambientVideoUrl?: string;
  hotspots: Tour2DHotspot[];
}

export const TOUR_2D_SCENES: Tour2DScene[] = [
  {
    id: 'facade',
    titleVi: 'Mặt Tiền Phố Hoa',
    shortLabelVi: 'Mặt tiền',
    floorLabelVi: 'Ngoài Phố · Phố Đi Bộ',
    descriptionVi:
      'Mặt tiền gỗ sồi hai tầng dưới mái ngói âm dương và bạt kẻ hồng kem. Chạm chấm trắng để bước thẳng vào từng khu vực.',
    zone: 'street',
    morningImg: '/images/tour2d/facade-morning.webp',
    eveningImg: '/images/tour2d/facade-evening.webp',
    hotspots: [
      {
        id: 'facade-to-flower',
        labelVi: 'Bước vào Quầy Hoa Tươi',
        sublabelVi: 'Kệ hoa nhiều tầng & bó sẵn',
        x: 41.0,
        y: 69.0,
        kind: 'navigate',
        targetScene: 'flower-stand',
      },
      {
        id: 'facade-to-aisle',
        labelVi: 'Đi Lối Giữa & Lên Cầu Thang',
        sublabelVi: 'Sảnh tầng 1 · Lối lên lầu 2',
        x: 50.0,
        y: 65.0,
        kind: 'navigate',
        targetScene: 'aisle-stairs',
      },
      {
        id: 'facade-to-bar',
        labelVi: 'Ghé Quầy Cafe & Bánh Ngọt',
        sublabelVi: 'Espresso Ý & bánh nướng mỗi sáng',
        x: 59.0,
        y: 70.0,
        kind: 'navigate',
        targetScene: 'cafe-bar',
      },
      {
        id: 'facade-to-balcony',
        labelVi: 'Ngắm Ban Công Lầu 2',
        sublabelVi: 'Bàn gỗ bistro & giỏ hoa hồng leo',
        x: 50.0,
        y: 39.0,
        kind: 'navigate',
        targetScene: 'balcony',
      },
    ],
  },
  {
    id: 'flower-stand',
    titleVi: 'Quầy Hoa Tươi Nhiều Tầng',
    shortLabelVi: 'Quầy hoa',
    floorLabelVi: 'Tầng 1 · Gian Hoa Đà Lạt',
    descriptionVi:
      'Hệ kệ giật cấp dày đặc hoa ly, hướng dương, hồng kem, tulip và bó giấy kraft gói sẵn mỗi sáng.',
    zone: 'floor1',
    morningImg: '/images/tour2d/flower-stand-morning.webp',
    eveningImg: '/images/tour2d/flower-stand-evening.webp',
    hotspots: [
      {
        id: 'flower-rose',
        labelVi: 'Hoa Hồng Kem Dâu',
        sublabelVi: '320.000đ / bó · Xem chi tiết',
        x: 56.5,
        y: 44.5,
        kind: 'flower',
        flowerId: 'flower_rose_pastel',
      },
      {
        id: 'flower-sunflower',
        labelVi: 'Hoa Hướng Dương Nắng',
        sublabelVi: '280.000đ / bó · Kệ tầng cao',
        x: 45.5,
        y: 39.5,
        kind: 'flower',
        flowerId: 'flower_sunflower',
      },
      {
        id: 'flower-tulip',
        labelVi: 'Hoa Tulip Cam Đào',
        sublabelVi: '480.000đ / bó · Cánh khép lạnh',
        x: 22.0,
        y: 56.5,
        kind: 'flower',
        flowerId: 'flower_tulip_peach',
      },
      {
        id: 'flower-bouquet',
        labelVi: 'Tự Phối & Gói Bó Hoa Riêng',
        sublabelVi: 'Bó giấy kraft & ruy-băng lụa',
        x: 52.5,
        y: 69.0,
        kind: 'bouquet',
      },
      {
        id: 'flower-to-bar',
        labelVi: 'Sang Quầy Cafe & Bánh',
        sublabelVi: 'Order đồ uống mang lên lầu',
        x: 91.5,
        y: 58.0,
        kind: 'navigate',
        targetScene: 'cafe-bar',
      },
    ],
  },
  {
    id: 'cafe-bar',
    titleVi: 'Quầy Bar Cafe & Tủ Bánh',
    shortLabelVi: 'Quầy bar',
    floorLabelVi: 'Tầng 1 · Góc Pha Chế',
    descriptionVi:
      'Quầy gỗ sồi mộc với máy pha espresso thủ công, tủ kính bánh croissant vàng giòn và kệ hũ thảo mộc trà hoa.',
    zone: 'floor1',
    morningImg: '/images/tour2d/cafe-bar-morning.webp',
    eveningImg: '/images/tour2d/cafe-bar-evening.webp',
    hotspots: [
      {
        id: 'bar-menu',
        labelVi: 'Mở Thực Đơn Cafe & Bánh Ngọt',
        sublabelVi: '9 món signature · Đặt qua Zalo',
        x: 68.0,
        y: 55.0,
        kind: 'bar',
      },
      {
        id: 'bar-to-aisle',
        labelVi: 'Đi Dọc Lối Giữa Lên Cầu Thang',
        sublabelVi: 'Lối lên không gian lầu 2',
        x: 23.0,
        y: 42.0,
        kind: 'navigate',
        targetScene: 'aisle-stairs',
      },
      {
        id: 'bar-to-table',
        labelVi: 'Đặt Bàn Góc Cửa Sổ Tầng 1',
        sublabelVi: 'Bàn đôi gỗ sồi · 2 chỗ ngồi',
        x: 9.0,
        y: 56.0,
        kind: 'table',
        tableLabel: 'Bàn Gỗ Sồi Tầng 1',
        seats: 2,
      },
      {
        id: 'bar-to-flower',
        labelVi: 'Quay Sang Quầy Hoa Tươi',
        sublabelVi: 'Ngắm kệ hoa tầng 1',
        x: 5.5,
        y: 58.0,
        kind: 'navigate',
        targetScene: 'flower-stand',
      },
    ],
  },
  {
    id: 'aisle-stairs',
    titleVi: 'Lối Giữa & Cầu Thang Lên Lầu',
    shortLabelVi: 'Lối đi',
    floorLabelVi: 'Tầng 1 · Trục Trung Tâm',
    descriptionVi:
      'Sàn gỗ sồi trải thảm hoa vintage nối thẳng từ cửa chính ra cầu thang gỗ cuối quán — một bên rực rỡ hoa tươi, một bên thơm mùi espresso.',
    zone: 'stairs',
    morningImg: '/images/tour2d/aisle-stairs-morning.webp',
    eveningImg: '/images/tour2d/aisle-stairs-evening.webp',
    hotspots: [
      {
        id: 'aisle-to-lounge',
        labelVi: 'Bước Lên Lounge Lầu 2',
        sublabelVi: 'Cầu thang gỗ · Góc cafe yên tĩnh',
        x: 52.5,
        y: 51.0,
        kind: 'navigate',
        targetScene: 'lounge-floor2',
      },
      {
        id: 'aisle-to-flower',
        labelVi: 'Vào Gần Quầy Hoa Tươi',
        sublabelVi: 'Ngắm kệ hoa nhiều tầng bên trái',
        x: 20.0,
        y: 64.0,
        kind: 'navigate',
        targetScene: 'flower-stand',
      },
      {
        id: 'aisle-to-bar',
        labelVi: 'Sang Quầy Pha Chế Cafe',
        sublabelVi: 'Order cafe & bánh bên phải',
        x: 80.0,
        y: 60.0,
        kind: 'navigate',
        targetScene: 'cafe-bar',
      },
      {
        id: 'aisle-to-balcony',
        labelVi: 'Lên Gác Lửng & Ban Công Lầu 2',
        sublabelVi: 'Nhìn từ gác lửng mặt tiền',
        x: 50.0,
        y: 14.0,
        kind: 'navigate',
        targetScene: 'balcony',
      },
    ],
  },
  {
    id: 'lounge-floor2',
    titleVi: 'Phòng Cafe Lounge Lầu 2',
    shortLabelVi: 'Lầu 2',
    floorLabelVi: 'Tầng 2 · Không Gian Thưởng Trà',
    descriptionVi:
      'Trần gỗ áp mái với quạt trần cổ điển, kệ cây xanh gốm mộc, tranh thực vật và cửa kính mở rộng đón nắng sớm từ ban công.',
    zone: 'floor2',
    morningImg: '/images/tour2d/lounge-floor2-morning.webp',
    eveningImg: '/images/tour2d/lounge-floor2-evening.webp',
    hotspots: [
      {
        id: 'lounge-to-balcony',
        labelVi: 'Bước Ra Ban Công Ngắm Phố',
        sublabelVi: 'Cửa kính đôi tràn ánh sáng',
        x: 50.0,
        y: 55.0,
        kind: 'navigate',
        targetScene: 'balcony',
      },
      {
        id: 'lounge-table-left',
        labelVi: 'Đặt Bàn Góc Kệ Cây (Lầu 2)',
        sublabelVi: 'Bàn tròn gỗ sồi · 3 chỗ ngồi',
        x: 15.0,
        y: 74.0,
        kind: 'table',
        tableLabel: 'Bàn Góc Kệ Cây Lầu 2',
        seats: 3,
      },
      {
        id: 'lounge-table-right',
        labelVi: 'Đặt Bàn Góc Nắng (Lầu 2)',
        sublabelVi: 'Bàn tròn cạnh tranh hoa · 3 chỗ',
        x: 85.0,
        y: 74.0,
        kind: 'table',
        tableLabel: 'Bàn Góc Nắng Lầu 2',
        seats: 3,
      },
      {
        id: 'lounge-to-stairs',
        labelVi: 'Quay Lại Cầu Thang Tầng 1',
        sublabelVi: 'Quay về quầy hoa & quầy bar',
        x: 92.5,
        y: 48.0,
        kind: 'navigate',
        targetScene: 'aisle-stairs',
      },
    ],
  },
  {
    id: 'balcony',
    titleVi: 'Ban Công Hoa Ngắm Phố',
    shortLabelVi: 'Ban công',
    floorLabelVi: 'Tầng 2 · Ngoài Trời',
    descriptionVi:
      'Góc ngồi yêu thích nhất mỗi buổi sáng và hoàng hôn giữa hàng dương xỉ rủ xanh, bồn hoa hồng phấn và gió phố nhẹ.',
    zone: 'balcony',
    morningImg: '/images/tour2d/balcony-morning.webp',
    eveningImg: '/images/tour2d/balcony-evening.webp',
    hotspots: [
      {
        id: 'balcony-table',
        labelVi: 'Đặt Bàn Ban Công Ngắm Phố',
        sublabelVi: 'Bàn bistro gỗ · 2 chỗ view phố',
        x: 50.0,
        y: 69.0,
        kind: 'table',
        tableLabel: 'Bàn Ban Công Ngắm Phố Lầu 2',
        seats: 2,
      },
      {
        id: 'balcony-to-lounge',
        labelVi: 'Lùi Vào Phòng Lounge Lầu 2',
        sublabelVi: 'Không gian điều hòa & kệ sách',
        x: 16.0,
        y: 58.0,
        kind: 'navigate',
        targetScene: 'lounge-floor2',
      },
      {
        id: 'balcony-to-facade',
        labelVi: 'Xuống Ngắm Toàn Cảnh Mặt Tiền',
        sublabelVi: 'Góc nhìn từ phố đi bộ',
        x: 74.0,
        y: 50.0,
        kind: 'navigate',
        targetScene: 'facade',
      },
    ],
  },
];

export function getTour2DSceneById(id: Tour2DSceneId): Tour2DScene {
  return TOUR_2D_SCENES.find((scene) => scene.id === id) ?? TOUR_2D_SCENES[0];
}

export function getTimePhotoFilterStyle(timeOfDay: TimeOfDay): CSSProperties {
  if (timeOfDay === 'afternoon') {
    return {
      filter: 'sepia(0.18) saturate(1.16) brightness(0.97) contrast(1.04)',
    };
  }
  return {};
}
