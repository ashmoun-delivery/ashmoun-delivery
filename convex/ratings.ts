import { ConvexError, v } from "convex/values";
import { mutation } from "./_generated/server";
import { requireUser } from "./lib/session";

export const rate = mutation({
  args: { orderId: v.id("orders"), stars: v.number() },
  handler: async (ctx, { orderId, stars }) => {
    const user = await requireUser(ctx);
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw new ConvexError("اختار من نجمة لخمس نجوم");
    const order = await ctx.db.get(orderId);
    if (order === null || order.userId !== user._id) throw new ConvexError("الطلب غير موجود");
    if (order.status !== "delivered") throw new ConvexError("تقدر تقيم الطلب بعد ما يوصلك");
    if (order.rating !== undefined) throw new ConvexError("قيمت الطلب ده قبل كده");

    await ctx.db.patch(order._id, { rating: stars });
    const shop = await ctx.db.get(order.shopId);
    if (shop === null) return;
    const count = shop.ratingCount ?? 0;
    await ctx.db.patch(shop._id, {
      rating: count === 0 ? stars : (shop.rating * count + stars) / (count + 1),
      ratingCount: count + 1,
    });
  },
});
