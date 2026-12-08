import { ConvexError, v } from "convex/values";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { withShopImage } from "./lib/images";
import { requireAdmin } from "./lib/session";
import { slugify } from "./lib/slugs";

export const zones = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.db.query("zones").withIndex("by_sort").collect();
  },
});

// Every shop, including paused ones, for the shop-category editor.
export const allShops = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const shops = await ctx.db.query("shops").collect();
    return await Promise.all(shops.map((shop) => withShopImage(ctx, shop)));
  },
});

export const updateZone = mutation({
  args: { zoneId: v.id("zones"), deliveryFee: v.optional(v.number()), active: v.optional(v.boolean()) },
  handler: async (ctx, { zoneId, deliveryFee, active }) => {
    await requireAdmin(ctx);
    if (deliveryFee !== undefined && (!Number.isFinite(deliveryFee) || deliveryFee < 0 || deliveryFee > 200)) {
      throw new ConvexError("يجب أن تكون رسوم التوصيل بين 0 و200 ج.م");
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

// Removes a shop together with its menu: products are deleted, while order
// history keeps its snapshots (orders copy shopName and item lines at order time), so past
// orders keep rendering after the shop is gone.
export const deleteShop = mutation({
  args: { shopId: v.id("shops") },
  handler: async (ctx, { shopId }) => {
    await requireAdmin(ctx);
    const shop = await ctx.db.get(shopId);
    if (shop === null) throw new ConvexError("المحل غير موجود");
    for (const product of await ctx.db
      .query("products")
      .withIndex("by_shop", (q) => q.eq("shopId", shopId))
      .collect()) {
      await ctx.db.delete(product._id);
    }
    // Shop-page category links would otherwise point at a deleted shop.
    for (const link of await ctx.db
      .query("shopCategoryShops")
      .withIndex("by_shop", (q) => q.eq("shopId", shopId))
      .collect()) {
      await ctx.db.delete(link._id);
    }
    await ctx.db.delete(shopId);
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
        throw new ConvexError(`يجب أن يكون السعر ${-largestDiscount} ج.م على الأقل بسبب خيارات الخصم`);
      }
    }
    await ctx.db.patch(productId, {
      ...(price === undefined ? {} : { price }),
      ...(available === undefined ? {} : { available }),
    });
  },
});

// Category names must stay unique (the admin screen and the category strip both
// show them by name) and every category keeps a unique slug, since the shop
// listing routes by slug.
async function categorySlug(
  ctx: MutationCtx,
  name: string,
  exclude?: Id<"categories">,
): Promise<string> {
  const base = slugify(name) || "category";
  const taken = new Set(
    (await ctx.db.query("categories").collect())
      .filter((row) => row._id !== exclude && row.slug !== undefined)
      .map((row) => row.slug as string),
  );
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

function cleanCategoryName(name: string): string {
  const clean = name.trim();
  if (clean.length === 0) throw new ConvexError("اسم القسم مطلوب");
  if (clean.length > 40) throw new ConvexError("اسم القسم طويل جدًا");
  return clean;
}

function cleanCategoryEmoji(emoji: string): string {
  const clean = emoji.trim();
  if (clean.length === 0) throw new ConvexError("رمز القسم مطلوب");
  if (clean.length > 8) throw new ConvexError("رمز القسم غير صحيح");
  return clean;
}

export const createCategory = mutation({
  args: { name: v.string(), emoji: v.string(), tint: v.optional(v.string()) },
  handler: async (ctx, { name, emoji, tint }) => {
    await requireAdmin(ctx);
    const cleanName = cleanCategoryName(name);
    const cleanEmoji = cleanCategoryEmoji(emoji);
    const categories = await ctx.db.query("categories").collect();
    if (categories.some((row) => row.name === cleanName)) {
      throw new ConvexError("هذا القسم موجود بالفعل");
    }
    const sortOrder = categories.reduce((max, row) => Math.max(max, row.sortOrder), -1) + 1;
    return await ctx.db.insert("categories", {
      name: cleanName,
      emoji: cleanEmoji,
      tint: tint?.trim() || "#FDE7D9",
      sortOrder,
      slug: await categorySlug(ctx, cleanName),
    });
  },
});

export const updateCategory = mutation({
  args: {
    categoryId: v.id("categories"),
    name: v.optional(v.string()),
    emoji: v.optional(v.string()),
    tint: v.optional(v.string()),
  },
  handler: async (ctx, { categoryId, name, emoji, tint }) => {
    await requireAdmin(ctx);
    const category = await ctx.db.get(categoryId);
    if (category === null) throw new ConvexError("القسم غير موجود");

    const changes: { name?: string; emoji?: string; tint?: string; slug?: string } = {};
    if (name !== undefined) {
      const cleanName = cleanCategoryName(name);
      const sameName = (await ctx.db.query("categories").collect()).some(
        (row) => row._id !== categoryId && row.name === cleanName,
      );
      if (sameName) throw new ConvexError("هذا القسم موجود بالفعل");
      changes.name = cleanName;
      if (cleanName !== category.name) changes.slug = await categorySlug(ctx, cleanName, categoryId);
    }
    if (emoji !== undefined) changes.emoji = cleanCategoryEmoji(emoji);
    if (tint !== undefined) changes.tint = tint.trim() || "#FDE7D9";

    await ctx.db.patch(categoryId, changes);
  },
});

// Refuses to delete a category that still has shops, so the catalog can never
// lose a shop's category. Orders keep their own snapshots either way.
export const deleteCategory = mutation({
  args: { categoryId: v.id("categories") },
  handler: async (ctx, { categoryId }) => {
    await requireAdmin(ctx);
    const category = await ctx.db.get(categoryId);
    if (category === null) throw new ConvexError("القسم غير موجود");
    const shop = await ctx.db
      .query("shops")
      .withIndex("by_category", (q) => q.eq("categoryId", categoryId))
      .first();
    if (shop !== null) throw new ConvexError("لا يمكن حذف قسم يحتوي على محلات — انقل المحلات لقسم آخر أولًا");
    const shopCategory = await ctx.db
      .query("shopCategories")
      .withIndex("by_section", (q) => q.eq("sectionId", categoryId))
      .first();
    if (shopCategory !== null) {
      throw new ConvexError("لا يمكن حذف قسم رئيسي يحتوي على أقسام محلات — احذفها أولًا");
    }
    await ctx.db.delete(categoryId);
  },
});

// Product Categories (menu categories within a shop)

function cleanProductCategoryName(name: string): string {
  const clean = name.trim();
  if (clean.length === 0) throw new ConvexError("اسم قسم القائمة مطلوب");
  if (clean.length > 40) throw new ConvexError("اسم قسم القائمة طويل جدًا");
  return clean;
}

function cleanProductCategoryEmoji(emoji: string): string {
  const clean = emoji.trim();
  if (clean.length === 0) throw new ConvexError("رمز قسم القائمة مطلوب");
  if (clean.length > 8) throw new ConvexError("رمز قسم القائمة غير صحيح");
  return clean;
}

async function productCategorySlug(
  ctx: MutationCtx,
  shopId: Id<"shops">,
  name: string,
  exclude?: Id<"productCategories">,
): Promise<string> {
  const base = slugify(name) || "category";
  const taken = new Set(
    (await ctx.db.query("productCategories").withIndex("by_shop", (q) => q.eq("shopId", shopId)).collect())
      .filter((row) => row._id !== exclude && row.slug !== undefined)
      .map((row) => row.slug as string),
  );
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

export const createProductCategory = mutation({
  args: { shopId: v.id("shops"), name: v.string(), emoji: v.string(), tint: v.optional(v.string()) },
  handler: async (ctx, { shopId, name, emoji, tint }) => {
    await requireAdmin(ctx);
    const cleanName = cleanProductCategoryName(name);
    const cleanEmoji = cleanProductCategoryEmoji(emoji);
    const categories = await ctx.db.query("productCategories").withIndex("by_shop", (q) => q.eq("shopId", shopId)).collect();
    if (categories.some((row) => row.name === cleanName)) {
      throw new ConvexError("هذا القسم موجود بالفعل في هذا المحل");
    }
    const sortOrder = categories.reduce((max, row) => Math.max(max, row.sortOrder), -1) + 1;
    return await ctx.db.insert("productCategories", {
      shopId,
      name: cleanName,
      emoji: cleanEmoji,
      tint: tint?.trim() || "#FDE7D9",
      sortOrder,
      slug: await productCategorySlug(ctx, shopId, cleanName),
    });
  },
});

export const updateProductCategory = mutation({
  args: {
    categoryId: v.id("productCategories"),
    name: v.optional(v.string()),
    emoji: v.optional(v.string()),
    tint: v.optional(v.string()),
  },
  handler: async (ctx, { categoryId, name, emoji, tint }) => {
    await requireAdmin(ctx);
    const category = await ctx.db.get(categoryId);
    if (category === null) throw new ConvexError("قسم القائمة غير موجود");

    const changes: { name?: string; emoji?: string; tint?: string; slug?: string } = {};
    if (name !== undefined) {
      const cleanName = cleanProductCategoryName(name);
      const sameName = (
        await ctx.db.query("productCategories").withIndex("by_shop", (q) => q.eq("shopId", category.shopId)).collect()
      ).some((row) => row._id !== categoryId && row.name === cleanName);
      if (sameName) throw new ConvexError("هذا القسم موجود بالفعل في هذا المحل");
      changes.name = cleanName;
      if (cleanName !== category.name) changes.slug = await productCategorySlug(ctx, category.shopId, cleanName, categoryId);
    }
    if (emoji !== undefined) changes.emoji = cleanProductCategoryEmoji(emoji);
    if (tint !== undefined) changes.tint = tint.trim() || "#FDE7D9";

    await ctx.db.patch(categoryId, changes);
  },
});

export const deleteProductCategory = mutation({
  args: { categoryId: v.id("productCategories") },
  handler: async (ctx, { categoryId }) => {
    await requireAdmin(ctx);
    const category = await ctx.db.get(categoryId);
    if (category === null) throw new ConvexError("قسم القائمة غير موجود");
    const product = await ctx.db.query("products").withIndex("by_shop_category", (q) => q.eq("shopId", category.shopId).eq("categoryId", categoryId)).first();
    if (product !== null) throw new ConvexError("لا يمكن حذف قسم يحتوي على منتجات — انقل المنتجات لقسم آخر أولًا");
    await ctx.db.delete(categoryId);
  },
});

export const reorderProductCategories = mutation({
  args: { shopId: v.id("shops"), categoryIds: v.array(v.id("productCategories")) },
  handler: async (ctx, { shopId, categoryIds }) => {
    await requireAdmin(ctx);
    for (let i = 0; i < categoryIds.length; i++) {
      await ctx.db.patch(categoryIds[i], { sortOrder: i });
    }
  },
});

export const getProductCategories = query({
  args: { shopId: v.id("shops") },
  handler: async (ctx, { shopId }) => {
    await requireAdmin(ctx);
    return await ctx.db.query("productCategories").withIndex("by_shop", (q) => q.eq("shopId", shopId)).collect();
  },
});

export const updateProductCategoryByAdmin = mutation({
  args: {
    productId: v.id("products"),
    categoryId: v.optional(v.id("productCategories")),
  },
  handler: async (ctx, { productId, categoryId }) => {
    await requireAdmin(ctx);
    const product = await ctx.db.get(productId);
    if (product === null) throw new ConvexError("المنتج غير موجود");
    if (categoryId !== undefined) {
      const cat = await ctx.db.get(categoryId);
      if (cat === null || cat.shopId !== product.shopId) {
        throw new ConvexError("القسم غير موجود في هذا المحل");
      }
    }
    await ctx.db.patch(productId, { categoryId: categoryId ?? undefined });
  },
});
