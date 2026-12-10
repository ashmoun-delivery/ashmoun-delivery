import { useConvex } from "convex/react";
import { router } from "expo-router";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { addToCart, useCart } from "./cart";
import { errorMessage } from "./errors";
import { showToast } from "./toast";

function leftOutNote(names: string[]) {
  if (names.length === 0) return "";
  return names.length === 1 ? ` · ${names[0]} مش متاح دلوقتي` : ` · ${names.join("، ")} مش متاحين دلوقتي`;
}

export function useOrderAgain() {
  const convex = useConvex();
  const [pendingId, setPendingId] = useState<Id<"orders"> | null>(null);

  async function orderAgain(orderId: Id<"orders">) {
    if (pendingId !== null) return;
    setPendingId(orderId);
    try {
      const { shop, lines, leftOut, hadNotes } = await convex.query(api.reorder.lines, { orderId });
      const [first, ...rest] = lines;
      if (first === undefined) {
        showToast({ message: `مفيش حاجة من الطلب ده متاحة في ${shop.name} دلوقتي`, tone: "error" });
        return;
      }
      if (!(await addToCart(shop, first))) return;
      for (const line of rest) useCart.getState().add(shop, line);
      router.push("/cart");
      showToast({
        message: `اتضاف للسلة${leftOutNote(leftOut)}${hadNotes ? " · اكتب ملاحظات الأصناف تاني لو محتاجها" : ""}`,
        icon: "cart",
      });
    } catch (e) {
      showToast({ message: errorMessage(e), tone: "error" });
    } finally {
      setPendingId(null);
    }
  }

  return { orderAgain, pendingId };
}
