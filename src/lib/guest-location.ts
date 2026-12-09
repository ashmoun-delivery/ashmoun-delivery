import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Id } from "@/convex/_generated/dataModel";

export type GuestLocation = {
  lat?: number;
  lng?: number;
  address?: string;
  zoneId?: Id<"zones">;
  zoneName?: string;
  deliveryFee?: number;
  at?: number;
};

type State = {
  location: GuestLocation | null;
  setLocation: (loc: GuestLocation | null) => void;
  clear: () => void;
};

export const useGuestLocation = create<State>()(
  persist(
    (set) => ({
      location: null,
      setLocation: (loc) => set({ location: loc }),
      clear: () => set({ location: null }),
    }),
    { name: "guest-location", storage: createJSONStorage(() => AsyncStorage) },
  ),
);
