export type ThemeId = 'pastel' | 'korean' | 'vintage';

export type ChairStyle = 'wood_round' | 'rattan_cream' | 'espresso_bistro';

export interface ThemePreset {
  id: ThemeId;
  nameVi: string;
  descriptionVi: string;
  swatch: string[];
  wallColor: string;
  accentWallColor: string;
  floorColor: string;
  floorPlankAlt: string;
  ceilingColor: string;
  woodPrimary: string;
  woodSecondary: string;
  counterTop: string;
  fabricPrimary: string;
  fabricSecondary: string;
  metalAccent: string;
  trimColor: string;
}

export const THEME_PRESETS: Record<ThemeId, ThemePreset> = {
  pastel: {
    id: 'pastel',
    nameVi: 'Pastel Ấm Áp',
    descriptionVi: 'Gỗ sồi mật ong, tường kem dịu nhẹ và điểm nhấn xanh lá sage',
    swatch: ['#F7F0E6', '#E6B8A2', '#9E6B43', '#C59252'],
    wallColor: '#F7F0E6',
    accentWallColor: '#F0DCD4',
    floorColor: '#B8845A',
    floorPlankAlt: '#A8744B',
    ceilingColor: '#FFFDF9',
    woodPrimary: '#9E6B43',
    woodSecondary: '#7A4D2E',
    counterTop: '#F7EFE6',
    fabricPrimary: '#E8B4B8',
    fabricSecondary: '#9CB89E',
    metalAccent: '#C59252',
    trimColor: '#EFE0D0',
  },
  korean: {
    id: 'korean',
    nameVi: 'Korean Minimalist',
    descriptionVi: 'Tối giản tinh tế với trắng sữa, gỗ sồi nhạt và tông be trung tính',
    swatch: ['#F7F5F0', '#DDD3C5', '#B9A995', '#5A524A'],
    wallColor: '#F6F4EF',
    accentWallColor: '#EAE3D8',
    floorColor: '#DDD0BC',
    floorPlankAlt: '#D2C3AD',
    ceilingColor: '#FFFFFF',
    woodPrimary: '#D8BE9E',
    woodSecondary: '#BBA080',
    counterTop: '#EFECE6',
    fabricPrimary: '#D6C7B2',
    fabricSecondary: '#B5B8AD',
    metalAccent: '#6B6259',
    trimColor: '#EDE8DF',
  },
  vintage: {
    id: 'vintage',
    nameVi: 'Vintage Rustic',
    descriptionVi: 'Gỗ óc chó trầm ấm, tường kem cổ điển và ánh đồng hoài niệm',
    swatch: ['#EFE5D5', '#8C5E3C', '#5C4033', '#6E7F65'],
    wallColor: '#EFE4D2',
    accentWallColor: '#DFCBB2',
    floorColor: '#8B5E3C',
    floorPlankAlt: '#7B5132',
    ceilingColor: '#F4ECDD',
    woodPrimary: '#7C4E32',
    woodSecondary: '#593622',
    counterTop: '#D9C8B2',
    fabricPrimary: '#78866B',
    fabricSecondary: '#B57B5A',
    metalAccent: '#9E7442',
    trimColor: '#69442B',
  },
};

export const WALL_COLOR_SWATCHES = [
  { id: 'theme', label: 'Theo phong cách', hex: null as string | null },
  { id: 'cream', label: 'Kem sữa', hex: '#FAF0E6' },
  { id: 'blush', label: 'Hồng phấn', hex: '#F7E1DF' },
  { id: 'sage', label: 'Xanh lá nhạt', hex: '#E5EFE4' },
  { id: 'butter', label: 'Vàng bơ', hex: '#FBF1D6' },
  { id: 'warm_gray', label: 'Xám ấm', hex: '#EAE5DF' },
];

export const CHAIR_STYLES: Record<
  ChairStyle,
  { label: string; seatColor: string; frameColor: string; roundSeat: boolean }
> = {
  wood_round: {
    label: 'Gỗ tròn Bắc Âu',
    seatColor: '#E5C4A1',
    frameColor: '#A87952',
    roundSeat: true,
  },
  rattan_cream: {
    label: 'Mây đan kem',
    seatColor: '#EDE1CF',
    frameColor: '#C9A882',
    roundSeat: false,
  },
  espresso_bistro: {
    label: 'Bistro nâu trầm',
    seatColor: '#5C3D2E',
    frameColor: '#3B251B',
    roundSeat: true,
  },
};
