import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type GuestOrder = {
  _id: string;
  _creationTime: number;
  shopName: string;
  status: string;
  items: Array<{ name: string; quantity: number }>;
  total: number;
  userId?: string;
  // "special" requests (free-text/photo) have no menu items.
  kind?: "standard" | "special";
  description?: string;
};

type State = {
  orders: GuestOrder[];
  add: (order: GuestOrder) => void;
  remove: (orderId: string) => void;
  clear: () => void;
  hydrated: boolean;
  setHydrated: (hydrated: boolean) => void;
};

const GUEST_ORDERS_KEY = "guest_orders";

export const useGuestOrders = create<State>()(
  persist(
    (set) => ({
      orders: [],
      add: (order) =>
        set((state) => ({
          orders: [order, ...state.orders.filter((o) => o._id !== order._id)],
        })),
      remove: (orderId) =>
        set((state) => ({
          orders: state.orders.filter((o) => o._id !== orderId),
        })),
      clear: () => set({ orders: [] }),
      hydrated: false,
      setHydrated: (hydrated) => set({ hydrated }),
    }),
    {
      name: GUEST_ORDERS_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);