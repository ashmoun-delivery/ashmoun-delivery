import { ConvexError, v } from "convex/values";
import { mutation } from "./_generated/server";
import { requireAdmin } from "./lib/session";

export const setShopPaused = mutation({
  args: { shopId: v.id("shops"), paused: v.boolean() },
  handler: async (ctx, { shopId, paused }) => {
    await requireAdmin(ctx);
    await ctx.db.patch(shopId, { paused });
  },
});

export const updateProduct = mutation({
  args: { productId: v.id("products"), price: v.optional(v.number()), available: v.optional(v.boolean()) },
  handler: async (ctx, { productId, price, available }) => {
    await requireAdmin(ctx);
    if (price !== undefined) {
      if (!Number.isFinite(price) || price <= 0 || price > 100_000) throw new ConvexError("سعر غير صحيح");
      const product = await ctx.db.get(productId);
      if (product === null) throw new ConvexError("المنتج غير موجود");
      const largestDiscount = product.optionGroups.reduce((sum, group) => {
        const discounts = group.options
          .map((o) => o.priceDelta)
          .filter((delta) => delta < 0)
          .sort((a, b) => a - b)
          .slice(0, group.max);
        return sum + discounts.reduce((a, b) => a + b, 0);
      }, 0);
      if (price + largestDiscount < 0) {
        throw new ConvexError(`السعر لازم يكون ${-largestDiscount} ج.م على الأقل عشان اختيارات الخصم`);
      }
    }
    await ctx.db.patch(productId, {
      ...(price === undefined ? {} : { price }),
      ...(available === undefined ? {} : { available }),
    });
  },
});
