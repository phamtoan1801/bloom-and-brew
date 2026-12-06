import { create } from 'zustand';
import { localShopRepository } from '../data/repository';

export interface BouquetStem {
  uid: string;
  flowerId: string;
}

export interface WrapOption {
  id: string;
  labelVi: string;
  colorHex: string;
  ribbonHex: string;
  priceVnd: number;
}

export const WRAP_OPTIONS: WrapOption[] = [
  {
    id: 'kraft_warm',
    labelVi: 'Giấy Kraft Vintage',
    colorHex: '#CFA67C',
    ribbonHex: '#8C4E3C',
    priceVnd: 25000,
  },
  {
    id: 'blush_silk',
    labelVi: 'Lụa Hồng Phấn',
    colorHex: '#F3C6CE',
    ribbonHex: '#D87C8F',
    priceVnd: 35000,
  },
  {
    id: 'cream_korean',
    labelVi: 'Giấy Mờ Kem Hàn',
    colorHex: '#F7EFE3',
    ribbonHex: '#9BB09E',
    priceVnd: 35000,
  },
  {
    id: 'sage_mist',
    labelVi: 'Xanh Sage Dịu Mát',
    colorHex: '#B6CBB6',
    ribbonHex: '#F4EAE0',
    priceVnd: 35000,
  },
];

const MAX_STEMS = 15;

let nextUid = 1;

interface BouquetState {
  stems: BouquetStem[];
  wrapId: string;
  cardNote: string;
  addStem: (flowerId: string) => void;
  removeLastStemOfFlower: (flowerId: string) => void;
  clearStems: () => void;
  loadSampleBouquet: () => void;
  setWrapId: (wrapId: string) => void;
  setCardNote: (note: string) => void;
  loadSharedBouquet: (
    items: Array<{ flowerId: string; count: number }>,
    wrapId?: string,
    cardNote?: string,
  ) => void;
  getTotalPriceVnd: () => number;
}

const createInitialStems = (): BouquetStem[] => [
  { uid: `stem_${nextUid++}`, flowerId: 'flower_rose_pastel' },
  { uid: `stem_${nextUid++}`, flowerId: 'flower_rose_pastel' },
  { uid: `stem_${nextUid++}`, flowerId: 'flower_rose_pastel' },
  { uid: `stem_${nextUid++}`, flowerId: 'flower_tulip_peach' },
  { uid: `stem_${nextUid++}`, flowerId: 'flower_daisy' },
  { uid: `stem_${nextUid++}`, flowerId: 'flower_daisy' },
  { uid: `stem_${nextUid++}`, flowerId: 'flower_lavender' },
];

export const useBouquetStore = create<BouquetState>((set, get) => ({
  stems: createInitialStems(),
  wrapId: 'blush_silk',
  cardNote: 'Gửi Đặng Việt Nhơn một góc tiệm hoa nhỏ thật dịu dàng 🌸 — Toàn',
  addStem: (flowerId) =>
    set((s) => {
      if (s.stems.length >= MAX_STEMS) return s;
      return { stems: [...s.stems, { uid: `stem_${nextUid++}`, flowerId }] };
    }),
  removeLastStemOfFlower: (flowerId) =>
    set((s) => {
      const idx = [...s.stems].reverse().findIndex((st) => st.flowerId === flowerId);
      if (idx === -1) return s;
      const realIdx = s.stems.length - 1 - idx;
      const copy = s.stems.slice();
      copy.splice(realIdx, 1);
      return { stems: copy };
    }),
  clearStems: () => set({ stems: [] }),
  loadSampleBouquet: () => set({ stems: createInitialStems() }),
  setWrapId: (wrapId) => set({ wrapId }),
  setCardNote: (cardNote) => set({ cardNote: cardNote.slice(0, 80) }),
  loadSharedBouquet: (items, wrapId, cardNote) =>
    set((s) => {
      const nextStems: BouquetStem[] = [];
      for (const item of items) {
        for (let i = 0; i < item.count && nextStems.length < MAX_STEMS; i++) {
          nextStems.push({ uid: `stem_${nextUid++}`, flowerId: item.flowerId });
        }
      }
      return {
        stems: nextStems.length > 0 ? nextStems : s.stems,
        wrapId: wrapId ?? s.wrapId,
        cardNote: cardNote !== undefined ? cardNote.slice(0, 80) : s.cardNote,
      };
    }),
  getTotalPriceVnd: () => {
    const { stems, wrapId } = get();
    const wrap = WRAP_OPTIONS.find((w) => w.id === wrapId) ?? WRAP_OPTIONS[0];
    const flowersSum = stems.reduce((acc, st) => {
      const f = localShopRepository.getFlowerById(st.flowerId);
      return acc + (f?.pricePerStemVnd ?? 0);
    }, 0);
    return stems.length === 0 ? 0 : flowersSum + wrap.priceVnd;
  },
}));
