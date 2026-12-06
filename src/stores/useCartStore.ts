import { create } from 'zustand';

export interface CartItem {
  id: string;
  kind: 'flower' | 'bouquet' | 'menu';
  titleVi: string;
  detailVi?: string;
  unitPriceVnd: number;
  quantity: number;
  imageUrl?: string;
}

export interface TableBookingDraft {
  tableLabel: string;
  seats: number;
}

interface CartState {
  items: CartItem[];
  tableBooking: TableBookingDraft | null;
  pickupTime: string;
  customerNote: string;
  addItem: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void;
  updateQuantity: (id: string, delta: number) => void;
  removeItem: (id: string) => void;
  setTableBooking: (booking: TableBookingDraft | null) => void;
  setPickupTime: (pickupTime: string) => void;
  setCustomerNote: (customerNote: string) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartState>((set) => ({
  items: [],
  tableBooking: null,
  pickupTime: '',
  customerNote: '',

  addItem: (item, quantity = 1) =>
    set((state) => {
      const existing = state.items.find((i) => i.id === item.id);
      if (existing) {
        return {
          items: state.items.map((i) =>
            i.id === item.id ? { ...i, quantity: i.quantity + quantity } : i,
          ),
        };
      }
      return {
        items: [...state.items, { ...item, quantity }],
      };
    }),

  updateQuantity: (id, delta) =>
    set((state) => ({
      items: state.items
        .map((i) => (i.id === id ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0),
    })),

  removeItem: (id) =>
    set((state) => ({
      items: state.items.filter((i) => i.id !== id),
    })),

  setTableBooking: (tableBooking) => set({ tableBooking }),
  setPickupTime: (pickupTime) => set({ pickupTime }),
  setCustomerNote: (customerNote) => set({ customerNote }),
  clearCart: () =>
    set({
      items: [],
      tableBooking: null,
      pickupTime: '',
      customerNote: '',
    }),
}));
