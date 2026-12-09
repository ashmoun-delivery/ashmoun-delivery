import { v } from "convex/values";
import { query, mutation, type QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { withCategoryImage, withShopImage } from "./lib/images";
import { ensureSlugs } from "./lib/slugs";

// Catalog browsing is public: guests can browse shops, categories and menus without an account.
// Authentication is enforced where it matters — orders.quote/orders.place under convex/orders.ts.

// Route params can carry either a slug ("food") or a stale-but-valid row id;
// resolve both so old links never dead-end.
async function resolveCategory(ctx: QueryCtx, slug: string): Promise<Doc<"categories"> | null> {
  const bySlug = await ctx.db.query("categories").withIndex("by_slug", (q) => q.eq("slug", slug)).first();
  if (bySlug !== null) return bySlug;
  const byId = ctx.db.normalizeId("categories", slug);
  return byId === null ? null : await ctx.db.get(byId);
}

// Shared detail view for the shop page, whichever way the route names the shop.
async function shopDetailView(ctx: QueryCtx, shop: Doc<"shops">) {
  const [products, categories, category] = await Promise.all([
    ctx.db
      .query("products")
      .withIndex("by_shop", (q) => q.eq("shopId", shop._id))
      .collect(),
    ctx.db
      .query("productCategories")
      .withIndex("by_shop", (q) => q.eq("shopId", shop._id))
      .collect(),
    shop.categoryId === undefined ? null : ctx.db.get(shop.categoryId),
  ]);

  // Group products by category
  const categoryMap = new Map(categories.map((c) => [c._id, { ...c, products: [] as Doc<"products">[] }]));
  const uncategorized: Doc<"products">[] = [];

  for (const product of products) {
    if (product.categoryId && categoryMap.has(product.categoryId)) {
      categoryMap.get(product.categoryId)!.products.push(product);
    } else {
      uncategorized.push(product);
    }
  }

  const sections = [
    ...(uncategorized.length > 0
      ? [{ _id: "uncategorized", name: "غير مصنف", products: uncategorized }]
      : []),
    ...categories
      .filter((c) => categoryMap.get(c._id)!.products.length > 0)
      .map((c) => categoryMap.get(c._id)!),
  ];

  return {
    shop: await withShopImage(ctx, shop),
    sections,
    category: category === null ? null : await withCategoryImage(ctx, category),
  };
}

export const categories = query({
  args: {},
  handler: async (ctx) => {
    const categories = await ctx.db.query("categories").withIndex("by_sort").collect();
    return await Promise.all(categories.map((category) => withCategoryImage(ctx, category)));
  },
});

export const shops = query({
  args: { categoryId: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const categoryId = args.categoryId === undefined ? null : ctx.db.normalizeId("categories", args.categoryId);
    if (args.categoryId !== undefined && categoryId === null) return [];
    const shops = categoryId
      ? await ctx.db
          .query("shops")
          .withIndex("by_category_sort", (q) => q.eq("categoryId", categoryId))
          .filter((q) => q.eq(q.field("paused"), false))
          .collect()
      : await ctx.db.query("shops").filter((q) => q.eq(q.field("paused"), false)).order("asc").collect();

    return await Promise.all(
      shops.map(async (shop) => ({
        ...(await withShopImage(ctx, shop)),
        categoryName: "",
      })),
    );
  },
});

export const category = query({
  args: { categoryId: v.string() },
  handler: async (ctx, args) => {
    const categoryId = ctx.db.normalizeId("categories", args.categoryId);
    const category = categoryId === null ? null : await ctx.db.get(categoryId);
    return category === null ? null : await withCategoryImage(ctx, category);
  },
});

// Route params arrive as plain strings, so a stale or malformed id returns null.
// Accepts a slug or a shop id, so old links keep working.
export const shop = query({
  args: { shopId: v.string() },
  handler: async (ctx, args) => {
    const shopId = ctx.db.normalizeId("shops", args.shopId);
    const shop = shopId === null ? null : await ctx.db.get(shopId);
    return shop === null ? null : await shopDetailView(ctx, shop);
  },
});

export const product = query({
  args: { productId: v.string() },
  handler: async (ctx, args) => {
    const productId = ctx.db.normalizeId("products", args.productId);
    const product = productId === null ? null : await ctx.db.get(productId);
    const shop = product === null ? null : await ctx.db.get(product.shopId);
    if (product === null || shop === null) return null;
    return { product, shop: await withShopImage(ctx, shop) };
  },
});

export const productsByIds = query({
  args: { ids: v.array(v.string()) },
  handler: async (ctx, args) => {
    const productIds = args.ids
      .map((id) => ctx.db.normalizeId("products", id))
      .filter((id): id is Id<"products"> => id !== null);
    const products = await Promise.all(productIds.map((id) => ctx.db.get(id)));
    return products.filter((p): p is Doc<"products"> => p !== null);
  },
});

export const shopBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const bySlug = await ctx.db.query("shops").withIndex("by_slug", (q) => q.eq("slug", args.slug)).first();
    const shop = bySlug ?? null;
    if (shop !== null) return await shopDetailView(ctx, shop);
    const byId = ctx.db.normalizeId("shops", args.slug);
    if (byId === null) return null;
    const shopById = await ctx.db.get(byId);
    return shopById === null ? null : await shopDetailView(ctx, shopById);
  },
});

export const categoryBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const category = await resolveCategory(ctx, args.slug);
    return category === null ? null : await withCategoryImage(ctx, category);
  },
});

// Shop-page categories are scoped to their section, so the same slug can exist
// in two sections without clashing.
async function resolveShopCategory(ctx: QueryCtx, sectionId: Id<"categories">, slug: string) {
  const bySlug = await ctx.db
    .query("shopCategories")
    .withIndex("by_slug", (q) => q.eq("slug", slug))
    .first();
  if (bySlug !== null && bySlug.sectionId === sectionId) return bySlug;
  const byId = ctx.db.normalizeId("shopCategories", slug);
  const row = byId === null ? null : await ctx.db.get(byId);
  return row !== null && row.sectionId === sectionId ? row : null;
}

export const shopsByCategorySlug = query({
  args: { categorySlug: v.string(), shopCategorySlug: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const category = await resolveCategory(ctx, args.categorySlug);
    if (category === null) return [];
    let shops = await ctx.db
      .query("shops")
      .withIndex("by_category_sort", (q) => q.eq("categoryId", category._id))
      .filter((q) => q.eq(q.field("paused"), false))
      .collect();

    if (args.shopCategorySlug !== undefined) {
      const shopCategory = await resolveShopCategory(ctx, category._id, args.shopCategorySlug);
      if (shopCategory === null) return [];
      const links = await ctx.db
        .query("shopCategoryShops")
        .withIndex("by_category", (q) => q.eq("shopCategoryId", shopCategory._id))
        .collect();
      const linked = new Set(links.map((link) => link.shopId));
      shops = shops.filter((shop) => linked.has(shop._id));
    }

    return await Promise.all(
      shops.map(async (shop) => ({
        ...(await withShopImage(ctx, shop)),
        categoryName: category.name,
      })),
    );
  },
});

// One-off (idempotent) data repair: gives slug-less categories and shops a
// unique slug so routing by slug always resolves.
export const backfillSlugs = mutation({
  args: {},
  handler: async (ctx) => await ensureSlugs(ctx),
});

export const updateShopSortOrder = mutation({
  args: { shopId: v.id("shops"), sortOrder: v.number() },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.shopId, { sortOrder: args.sortOrder });
  },
});
