import { useConvex } from "convex/react";
import { router } from "expo-router";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useCart } from "./cart";
import { confirm } from "./confirm";
import { errorMessage } from "./errors";
import { haptics } from "./haptics";
import { showToast } from "./toast";

function leftOutNote(names: string[]) {
  if (names.length === 0) return "";
  return names.length === 1 ? ` · ${names[0]} مش متاح دلوقتي` : ` · ${names.join("، ")} مش متاحين دلوقتي`;
}

/** Puts what can still be ordered from a past order in the cart, then opens the cart. */
export function useOrderAgain() {
  const convex = useConvex();
  const [pendingId, setPendingId] = useState<Id<"orders"> | null>(null);

  async function orderAgain(orderId: Id<"orders">) {
    if (pendingId !== null) return;
    setPendingId(orderId);
    try {
      const { shop, lines, leftOut } = await convex.query(api.reorder.lines, { orderId });
      if (lines.length === 0) {
        showToast({ message: `مفيش حاجة من الطلب ده متاحة في ${shop.name} دلوقتي`, tone: "error" });
        return;
      }
      const cart = useCart.getState();
      if (cart.shop && cart.shop.id !== shop.id && cart.lines.length > 0) {
        const replace = await confirm({
          title: "تبدأ سلة جديدة؟",
          message: `السلة فيها طلب من ${cart.shop.name}. الطلب الواحد بيكون من محل واحد، فلو كملت السلة هتتفضى.`,
          confirmLabel: "ابدأ سلة جديدة",
        });
        if (!replace) return;
      }
      for (const line of lines) cart.add(shop, line);
      haptics.tap();
      router.push("/cart");
      showToast({ message: `اتضاف للسلة${leftOutNote(leftOut)}`, icon: "✅" });
    } catch (e) {
      showToast({ message: errorMessage(e), tone: "error" });
    } finally {
      setPendingId(null);
    }
  }

  return { orderAgain, pendingId };
}
