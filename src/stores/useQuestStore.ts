import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type QuestStepId =
  | 'enter_shop'
  | 'inspect_flower'
  | 'order_drink'
  | 'visit_floor2'
  | 'craft_bouquet';

export interface QuestStepDefinition {
  id: QuestStepId;
  titleVi: string;
  hintVi: string;
}

export const QUEST_STEPS: QuestStepDefinition[] = [
  {
    id: 'enter_shop',
    titleVi: 'Dạo phố & bước qua chuông cửa tiệm',
    hintVi: 'Đi bộ qua cửa chính từ vỉa hè hoặc chọn nút Tầng 1',
  },
  {
    id: 'inspect_flower',
    titleVi: 'Ngắm một loài hoa tươi Tầng 1',
    hintVi: 'Chạm chấm phát sáng trên kệ hoa để xem ảnh thật & ý nghĩa',
  },
  {
    id: 'order_drink',
    titleVi: 'Gọi đồ uống tại Quầy Order Tầng 1',
    hintVi: 'Chạm Quầy Pha Chế Espresso ngay cửa vào để xem menu',
  },
  {
    id: 'visit_floor2',
    titleVi: 'Lên Lầu 2 & Ban Công ngắm phố',
    hintVi: 'Leo cầu thang gỗ bên phải hoặc bấm nút Lầu 2 / Ban Công',
  },
  {
    id: 'craft_bouquet',
    titleVi: 'Tự tay phối bó hoa tặng người thương',
    hintVi: 'Mở Tự cắm hoa và cắm thêm hoa hoặc lưu thiệp kỷ niệm',
  },
];

interface QuestState {
  completed: Record<QuestStepId, boolean>;
  lastCompletedStep: QuestStepId | null;
  completeStep: (id: QuestStepId) => boolean;
  resetQuest: () => void;
  completedCount: () => number;
  isAllCompleted: () => boolean;
}

const initialCompleted = (): Record<QuestStepId, boolean> => ({
  enter_shop: false,
  inspect_flower: false,
  order_drink: false,
  visit_floor2: false,
  craft_bouquet: false,
});

export const useQuestStore = create<QuestState>()(
  persist(
    (set, get) => ({
      completed: initialCompleted(),
      lastCompletedStep: null,
      completeStep: (id) => {
        const prev = get().completed[id];
        if (prev) return false;
        set((s) => ({
          completed: { ...s.completed, [id]: true },
          lastCompletedStep: id,
        }));
        return true;
      },
      resetQuest: () => set({ completed: initialCompleted(), lastCompletedStep: null }),
      completedCount: () => Object.values(get().completed).filter(Boolean).length,
      isAllCompleted: () => Object.values(get().completed).every(Boolean),
    }),
    {
      name: 'bloom-brew-quest-v1',
      storage: createJSONStorage(() =>
        typeof window !== 'undefined' ? window.localStorage : ({
          getItem: () => null,
          setItem: () => {},
          removeItem: () => {},
        } as unknown as Storage),
      ),
      partialize: (state) => ({
        completed: state.completed,
      }),
    },
  ),
);
