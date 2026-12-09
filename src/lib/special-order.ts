import type { Id } from "@/convex/_generated/dataModel";
import { create } from "zustand";

// One special/pharmacy request travelling from the input screen (cart tab or a
// pharmacy shop) to the confirmation screen, where contact + delivery details
// are collected before the order is written to the `orders` table.
export type SpecialOrderDraft = {
  description: string;
  imageUri: string | null;
  imageBase64: string | null;
  imageMimeType: string | null;
  shopId?: Id<"shops">;
  shopName?: string;
};

type State = {
  draft: SpecialOrderDraft | null;
  setDraft: (draft: SpecialOrderDraft) => void;
  clear: () => void;
};

export const useSpecialOrder = create<State>((set) => ({
  draft: null,
  setDraft: (draft) => set({ draft }),
  clear: () => set({ draft: null }),
}));
