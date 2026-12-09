import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx } from "./_generated/server";
import { requireAdmin } from "./lib/session";

export const zones = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.db.query("zones").withIndex("by_sort").collect();
  },
});

export const updateZone = mutation({
  args: { zoneId: v.id("zones"), deliveryFee: v.optional(v.number()), active: v.optional(v.boolean()) },
  handler: async (ctx, { zoneId, deliveryFee, active }) => {
    await requireAdmin(ctx);
    if (deliveryFee !== undefined && (!Number.isFinite(deliveryFee) || deliveryFee < 0 || deliveryFee > 200)) {
      throw new ConvexError("رسوم التوصيل لازم تكون بين 0 و 200 ج.م");
    }
    // In a Convex patch an undefined value deletes the field, so send only what changed.
    await ctx.db.patch(zoneId, {
      ...(deliveryFee === undefined ? {} : { deliveryFee }),
      ...(active === undefined ? {} : { active }),
    });
  },
});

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

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export const generatePhotoUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

type PhotoCheck = { kind: "ok"; url: string } | { kind: "rejected"; message: string };

async function checkPhoto(ctx: MutationCtx, storageId: Id<"_storage">): Promise<PhotoCheck> {
  const file = await ctx.db.system.get(storageId);
  const url = await ctx.storage.getUrl(storageId);
  if (file === null || url === null) return { kind: "rejected", message: "الصورة مش موجودة، جرب ترفعها تاني" };
  if (!file.contentType?.startsWith("image/") || file.size > MAX_PHOTO_BYTES) {
    await ctx.storage.delete(storageId);
    return { kind: "rejected", message: "لازم تكون صورة أصغر من 5 ميجا" };
  }
  return { kind: "ok", url };
}

/** Both photo setters resolve to an error message for a rejected upload (which is deleted), or null. */
export const setShopPhoto = mutation({
  args: { shopId: v.id("shops"), storageId: v.id("_storage") },
  handler: async (ctx, { shopId, storageId }) => {
    await requireAdmin(ctx);
    const shop = await ctx.db.get(shopId);
    if (shop === null) throw new ConvexError("المحل غير موجود");
    const photo = await checkPhoto(ctx, storageId);
    if (photo.kind === "rejected") return photo.message;
    if (shop.imageId !== undefined && shop.imageId !== storageId) await ctx.storage.delete(shop.imageId);
    await ctx.db.patch(shopId, { imageUrl: photo.url, imageId: storageId });
    return null;
  },
});

export const setProductPhoto = mutation({
  args: { productId: v.id("products"), storageId: v.id("_storage") },
  handler: async (ctx, { productId, storageId }) => {
    await requireAdmin(ctx);
    const product = await ctx.db.get(productId);
    if (product === null) throw new ConvexError("المنتج غير موجود");
    const photo = await checkPhoto(ctx, storageId);
    if (photo.kind === "rejected") return photo.message;
    if (product.imageId !== undefined && product.imageId !== storageId) await ctx.storage.delete(product.imageId);
    await ctx.db.patch(productId, { imageUrl: photo.url, imageId: storageId });
    return null;
  },
});
