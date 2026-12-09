import { ConvexError, v } from "convex/values";
import { query } from "./_generated/server";
import { priceLine } from "./lib/pricing";
import { requireUser } from "./lib/session";

/** What a past order would put in the cart today: current prices, minus what can't be ordered. */
export const lines = query({
  args: { orderId: v.id("orders") },
  handler: async (ctx, { orderId }) => {
    const user = await requireUser(ctx);
    const order = await ctx.db.get(orderId);
    if (order === null || order.userId !== user._id) throw new ConvexError("الطلب غير موجود");
    const shop = await ctx.db.get(order.shopId);
    if (shop === null) throw new ConvexError("المحل ده مش متاح دلوقتي");

    const lines = [];
    const leftOut: string[] = [];
    for (const item of order.items) {
      const product = await ctx.db.get(item.productId);
      const selections = item.selections ?? (item.optionsLabel === "" ? [] : null);
      const priced = product?.available && selections ? priceLine(product, selections) : null;
      if (product === null || selections === null || priced?.kind !== "ok") {
        leftOut.push(item.name);
        continue;
      }
      lines.push({
        productId: product._id,
        name: product.name,
        emoji: product.emoji,
        optionsLabel: priced.optionsLabel,
        selections,
        unitPrice: priced.unitPrice,
        quantity: item.quantity,
      });
    }
    return { shop: { id: shop._id, name: shop.name }, lines, leftOut };
  },
});
