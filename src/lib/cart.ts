import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQuery } from "convex/react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { isOpenAt } from "@/convex/lib/hours";
import { MAX_QUANTITY } from "@/convex/lib/pricing";
import { confirm } from "@/lib/confirm";
import { haptics } from "@/lib/haptics";

export type CartSelection = { groupKey: string; optionKeys: string[] };

export type CartLine = {
  key: string;
  productId: Id<"products">;
  name: string;
  emoji: string;
  optionsLabel: string;
  selections: CartSelection[];
  /** Missing on lines saved before dish notes existed. */
  note?: string;
  unitPrice: number;
  quantity: number;
};

export type CartShop = { id: Id<"shops">; name: string };

type CartState = {
  shop: CartShop | null;
  lines: CartLine[];
  add: (shop: CartShop, line: Omit<CartLine, "key">) => void;
  setQuantity: (key: string, quantity: number) => void;
  clear: () => void;
};

function lineKey(productId: string, selections: CartSelection[], note = "") {
  const normalized = selections
    .map((s) => `${s.groupKey}:${[...s.optionKeys].sort().join(",")}`)
    .sort()
    .join("|");
  return `${productId}#${normalized}#${note}`;
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      shop: null,
      lines: [],
      add: (shop, line) =>
        set((state) => {
          const lines = state.shop?.id === shop.id ? state.lines : [];
          const key = lineKey(line.productId, line.selections, line.note);
          const existing = lines.find((l) => l.key === key);
          return {
            shop,
            lines: existing
              ? lines.map((l) => (l.key === key ? { ...l, quantity: Math.min(MAX_QUANTITY, l.quantity + line.quantity) } : l))
              : [...lines, { ...line, key }],
          };
        }),
      setQuantity: (key, quantity) =>
        set((state) => {
          const lines =
            quantity <= 0
              ? state.lines.filter((l) => l.key !== key)
              : state.lines.map((l) => (l.key === key ? { ...l, quantity: Math.min(MAX_QUANTITY, quantity) } : l));
          return lines.length === 0 ? { shop: null, lines } : { lines };
        }),
      clear: () => set({ shop: null, lines: [] }),
    }),
    { name: "cart", storage: createJSONStorage(() => AsyncStorage) },
  ),
);

export function cartSubtotal(lines: CartLine[]) {
  return lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
}

// Saved unit prices can go stale; the cart and checkout show the server's current prices.
export function useCartQuote() {
  const shop = useCart((s) => s.shop);
  const lines = useCart((s) => s.lines);
  return useQuery(
    api.orders.quote,
    shop && lines.length > 0
      ? {
          shopId: shop.id,
          items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity, selections: l.selections })),
        }
      : "skip",
  );
}

export function cartCount(lines: CartLine[]) {
  return lines.reduce((sum, l) => sum + l.quantity, 0);
}

// Why the cart can't be ordered right now, or null when it can.
export function cartProblem(quote: ReturnType<typeof useCartQuote>, now: number) {
  if (quote === undefined) return null;
  if (quote.kind === "invalid") return quote.message;
  if (quote.deliveryPaused) return "التوصيل واقف دلوقتي، جرب كمان شوية";
  if (quote.paused) return "المحل واقف استقبال طلبات مؤقتاً، جرب كمان شوية";
  if (!isOpenAt(quote.hours, now)) return "المحل مقفول دلوقتي، تقدر تطلب لما يفتح";
  return null;
}

/** Asks before replacing a cart from another shop; resolves false when the customer keeps it. */
export async function addToCart(shop: CartShop, line: Omit<CartLine, "key">) {
  const current = useCart.getState().shop;
  if (current && current.id !== shop.id) {
    const replace = await confirm({
      title: "تبدأ سلة جديدة؟",
      message: `السلة فيها طلب من ${current.name}. الطلب الواحد بيكون من محل واحد، فلو كملت السلة هتتفضى.`,
      confirmLabel: "ابدأ سلة جديدة",
    });
    if (!replace) return false;
  }
  haptics.tap();
  useCart.getState().add(shop, line);
  return true;
}

export function usePlainLine(productId: Id<"products">) {
  return useCart((s) => s.lines.find((l) => l.productId === productId && l.selections.length === 0 && !l.note));
}
