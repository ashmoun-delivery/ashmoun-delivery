import { ConvexError, v } from "convex/values";
import { mutation } from "./_generated/server";
import { normalizeOrder } from "./lib/orders";
import { requireUser } from "./lib/session";

export const rate = mutation({
  /** `shopId` may be left out only for a one-shop order, as app builds from before per-shop ratings do. */
  args: { orderId: v.id("orders"), shopId: v.optional(v.id("shops")), stars: v.number() },
  handler: async (ctx, { orderId, shopId, stars }) => {
    const user = await requireUser(ctx);
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw new ConvexError("اختار من نجمة لخمس نجوم");
    const doc = await ctx.db.get(orderId);
    if (doc === null || doc.userId !== user._id) throw new ConvexError("الطلب غير موجود");
    if (doc.status !== "delivered") throw new ConvexError("تقدر تقيم الطلب بعد ما يوصلك");
    const order = normalizeOrder(doc);
    const rated = shopId === undefined ? (order.shops.length === 1 ? order.shops[0] : undefined) : order.shops.find((s) => s.shopId === shopId);
    if (rated === undefined) throw new ConvexError("المحل ده مش في الطلب");
    if (rated.rating !== undefined) throw new ConvexError("قيمت المحل ده قبل كده");

    await ctx.db.patch(order._id, {
      shops: order.shops.map((s) => (s.shopId === rated.shopId ? { ...s, rating: stars } : s)),
      shopId: undefined,
      shopName: undefined,
      rating: undefined,
    });
    const shop = await ctx.db.get(rated.shopId);
    if (shop === null) return;
    const count = shop.ratingCount ?? 0;
    await ctx.db.patch(shop._id, {
      rating: count === 0 ? stars : (shop.rating * count + stars) / (count + 1),
      ratingCount: count + 1,
    });
  },
});
