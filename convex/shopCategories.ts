import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { requireAdmin } from "./lib/session";
import { slugify } from "./lib/slugs";

// Shop-page categories live in their own table (`shopCategories`), separate from
// the home-page sections in `categories`. Each one belongs to one section and
// can be linked to any number of that section's shops.

async function resolveSection(ctx: QueryCtx, slug: string) {
  const bySlug = await ctx.db
    .query("categories")
    .withIndex("by_slug", (q) => q.eq("slug", slug))
    .first();
  if (bySlug !== null) return bySlug;
  const byId = ctx.db.normalizeId("categories", slug);
  return byId === null ? null : await ctx.db.get(byId);
}

async function shopCategorySlug(
  ctx: QueryCtx,
  sectionId: Id<"categories">,
  name: string,
  exclude?: Id<"shopCategories">,
): Promise<string> {
  const base = slugify(name) || "shop-category";
  const taken = new Set(
    (await ctx.db
      .query("shopCategories")
      .withIndex("by_section", (q) => q.eq("sectionId", sectionId))
      .collect())
      .filter((row) => row._id !== exclude && row.slug !== undefined)
      .map((row) => row.slug as string),
  );
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

function cleanName(name: string): string {
  const clean = name.trim();
  if (clean.length === 0) throw new ConvexError("اسم القسم مطلوب");
  if (clean.length > 40) throw new ConvexError("اسم القسم طويل جدًا");
  return clean;
}

function cleanEmoji(emoji: string): string {
  const clean = emoji.trim();
  if (clean.length === 0) throw new ConvexError("رمز القسم مطلوب");
  if (clean.length > 8) throw new ConvexError("رمز القسم غير صحيح");
  return clean;
}

// Shops can only be attached to a shop category that lives in their own section.
async function validShopIds(
  ctx: QueryCtx,
  sectionId: Id<"categories">,
  shopIds: Id<"shops">[],
): Promise<Id<"shops">[]> {
  const unique = [...new Set(shopIds)];
  for (const shopId of unique) {
    const shop = await ctx.db.get(shopId);
    if (shop === null) throw new ConvexError("بعض المحلات غير موجودة");
    if (shop.categoryId !== sectionId) throw new ConvexError("كل المحلات يجب أن تكون داخل نفس القسم");
  }
  return unique;
}

async function sectionExists(ctx: QueryCtx, sectionId: Id<"categories">) {
  const section = await ctx.db.get(sectionId);
  if (section === null) throw new ConvexError("القسم غير موجود");
  return section;
}

export const listBySectionSlug = query({
  args: { sectionSlug: v.string() },
  handler: async (ctx, { sectionSlug }) => {
    const section = await resolveSection(ctx, sectionSlug);
    if (section === null) return [];
    return await ctx.db
      .query("shopCategories")
      .withIndex("by_section", (q) => q.eq("sectionId", section._id))
      .collect();
  },
});

export const adminList = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const [categories, sections, shops, links] = await Promise.all([
      ctx.db.query("shopCategories").collect(),
      ctx.db.query("categories").collect(),
      ctx.db.query("shops").collect(),
      ctx.db.query("shopCategoryShops").collect(),
    ]);
    return categories
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((category) => ({
        ...category,
        sectionName: sections.find((row) => row._id === category.sectionId)?.name ?? "",
        shops: links
          .filter((link) => link.shopCategoryId === category._id)
          .map((link) => ({
            _id: link.shopId,
            name: shops.find((shop) => shop._id === link.shopId)?.name ?? "",
          }))
          .filter((shop) => shop.name !== ""),
      }));
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    emoji: v.string(),
    tint: v.optional(v.string()),
    sectionId: v.id("categories"),
    shopIds: v.array(v.id("shops")),
  },
  handler: async (ctx, { name, emoji, tint, sectionId, shopIds }) => {
    await requireAdmin(ctx);
    await sectionExists(ctx, sectionId);
    const clean = cleanName(name);
    const siblings = await ctx.db
      .query("shopCategories")
      .withIndex("by_section", (q) => q.eq("sectionId", sectionId))
      .collect();
    if (siblings.some((row) => row.name === clean)) {
      throw new ConvexError("هذا القسم موجود بالفعل في هذا القسم الرئيسي");
    }
    const shops = await validShopIds(ctx, sectionId, shopIds);
    const sortOrder = siblings.reduce((max, row) => Math.max(max, row.sortOrder), -1) + 1;
    const shopCategoryId = await ctx.db.insert("shopCategories", {
      name: clean,
      emoji: cleanEmoji(emoji),
      tint: tint?.trim() || "#FDE7D9",
      sectionId,
      sortOrder,
      slug: await shopCategorySlug(ctx, sectionId, clean),
    });
    for (const shopId of shops) {
      await ctx.db.insert("shopCategoryShops", { shopCategoryId, shopId });
    }
    return shopCategoryId;
  },
});

export const update = mutation({
  args: {
    shopCategoryId: v.id("shopCategories"),
    name: v.optional(v.string()),
    emoji: v.optional(v.string()),
    tint: v.optional(v.string()),
    sectionId: v.optional(v.id("categories")),
    shopIds: v.optional(v.array(v.id("shops"))),
  },
  handler: async (ctx, { shopCategoryId, name, emoji, tint, sectionId, shopIds }) => {
    await requireAdmin(ctx);
    const category = await ctx.db.get(shopCategoryId);
    if (category === null) throw new ConvexError("القسم غير موجود");

    const targetSectionId = sectionId ?? category.sectionId;
    const sectionChanged = targetSectionId !== category.sectionId;
    if (sectionChanged) await sectionExists(ctx, targetSectionId);

    const changes: {
      name?: string;
      emoji?: string;
      tint?: string;
      sectionId?: Id<"categories">;
      slug?: string;
    } = {};
    if (name !== undefined) {
      const clean = cleanName(name);
      const siblings = await ctx.db
        .query("shopCategories")
        .withIndex("by_section", (q) => q.eq("sectionId", targetSectionId))
        .collect();
      if (siblings.some((row) => row._id !== shopCategoryId && row.name === clean)) {
        throw new ConvexError("هذا القسم موجود بالفعل في هذا القسم الرئيسي");
      }
      changes.name = clean;
      if (clean !== category.name || sectionChanged) {
        changes.slug = await shopCategorySlug(ctx, targetSectionId, clean, shopCategoryId);
      }
    }
    if (emoji !== undefined) changes.emoji = cleanEmoji(emoji);
    if (tint !== undefined) changes.tint = tint.trim() || "#FDE7D9";
    if (sectionChanged) changes.sectionId = targetSectionId;

    // Moving a category between sections rebuilds the shop links, and the UI
    // always sends the new selection, so reject a move without one.
    if (sectionChanged && shopIds === undefined) {
      throw new ConvexError("اختر محلات القسم الجديد");
    }

    await ctx.db.patch(shopCategoryId, changes);

    if (shopIds !== undefined) {
      const shops = await validShopIds(ctx, targetSectionId, shopIds);
      for (const link of await ctx.db
        .query("shopCategoryShops")
        .withIndex("by_category", (q) => q.eq("shopCategoryId", shopCategoryId))
        .collect()) {
        await ctx.db.delete(link._id);
      }
      for (const shopId of shops) {
        await ctx.db.insert("shopCategoryShops", { shopCategoryId, shopId });
      }
    }
  },
});

export const remove = mutation({
  args: { shopCategoryId: v.id("shopCategories") },
  handler: async (ctx, { shopCategoryId }) => {
    await requireAdmin(ctx);
    const category = await ctx.db.get(shopCategoryId);
    if (category === null) throw new ConvexError("القسم غير موجود");
    for (const link of await ctx.db
      .query("shopCategoryShops")
      .withIndex("by_category", (q) => q.eq("shopCategoryId", shopCategoryId))
      .collect()) {
      await ctx.db.delete(link._id);
    }
    await ctx.db.delete(shopCategoryId);
  },
});
