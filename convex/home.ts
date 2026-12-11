import { ConvexError, v, type Infer } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { checkPhoto } from "./adminCatalog";
import { MAX_SECTION_ENTRIES, MAX_SECTION_TITLE } from "./lib/home";
import { requireAdmin } from "./lib/session";
import { bannerLink, sectionContent } from "./schema";

const step = v.union(v.literal(-1), v.literal(1));

type Ordered = { _id: string; sortOrder: number };
type SectionContent = Infer<typeof sectionContent>;

function swapPair<T extends Ordered>({ rows, id, by }: { rows: T[]; id: string; by: -1 | 1 }) {
  const index = rows.findIndex((row) => row._id === id);
  const row = rows[index];
  const other = rows[index + by];
  return row === undefined || other === undefined ? null : ([row, other] as const);
}

function swapIds<T extends string>({ ids, id, by }: { ids: T[]; id: string; by: -1 | 1 }) {
  const index = ids.findIndex((entry) => entry === id);
  const a = ids[index];
  const b = ids[index + by];
  if (a === undefined || b === undefined) return ids;
  return ids.map((entry) => (entry === a ? b : entry === b ? a : entry));
}

function editIds(content: SectionContent, edit: <T extends string>(ids: T[]) => T[]): SectionContent {
  switch (content.kind) {
    case "products":
      return { kind: "products", ids: edit(content.ids) };
    case "shops":
      return { kind: "shops", ids: edit(content.ids) };
    default: {
      const _exhaustive: never = content;
      return _exhaustive;
    }
  }
}

function nextSortOrder(rows: Ordered[]) {
  return (rows.at(-1)?.sortOrder ?? -1) + 1;
}

function cleanTitle(title: string) {
  const trimmed = title.trim();
  if (trimmed === "" || trimmed.length > MAX_SECTION_TITLE) throw new ConvexError(`العنوان لازم يكون من حرف لـ ${MAX_SECTION_TITLE} حرف`);
  return trimmed;
}

async function existingId<T extends "products" | "shops">(ctx: QueryCtx, { table, id }: { table: T; id: string }) {
  const normalized = ctx.db.normalizeId(table, id);
  if (normalized === null || (await ctx.db.get(normalized)) === null) throw new ConvexError("الحاجة دي مش موجودة");
  return normalized;
}

async function getSection(ctx: QueryCtx, sectionId: Id<"homeSections">) {
  const section = await ctx.db.get(sectionId);
  if (section === null) throw new ConvexError("القسم مش موجود");
  return section;
}

async function liveContent(ctx: QueryCtx, sectionId: Id<"homeSections">) {
  const { content } = await getSection(ctx, sectionId);
  const docs = await Promise.all(content.ids.map((id) => ctx.db.get(id)));
  const gone = new Set<string>(content.ids.filter((_, i) => docs[i] === null));
  return editIds(content, (ids) => ids.filter((id) => !gone.has(id)));
}

async function resolveSection(ctx: QueryCtx, section: Doc<"homeSections">) {
  const { content } = section;
  switch (content.kind) {
    case "products": {
      const products = (await Promise.all(content.ids.map((id) => ctx.db.get(id)))).filter(
        (p): p is Doc<"products"> => p !== null && p.available,
      );
      const shopIds = [...new Set(products.map((p) => p.shopId))];
      const shops = new Map((await Promise.all(shopIds.map((id) => ctx.db.get(id)))).flatMap((s) => (s ? [[s._id, s] as const] : [])));
      const items = products.flatMap((product) => {
        const shop = shops.get(product.shopId);
        return shop && !shop.paused ? [{ product, shop }] : [];
      });
      return { kind: "products" as const, _id: section._id, title: section.title, items };
    }
    case "shops": {
      const shops = (await Promise.all(content.ids.map((id) => ctx.db.get(id)))).filter(
        (s): s is Doc<"shops"> => s !== null && !s.paused,
      );
      return { kind: "shops" as const, _id: section._id, title: section.title, shops };
    }
    default: {
      const _exhaustive: never = content;
      return _exhaustive;
    }
  }
}

type ResolvedSection = Awaited<ReturnType<typeof resolveSection>>;

function isEmpty(section: ResolvedSection) {
  return section.kind === "products" ? section.items.length === 0 : section.shops.length === 0;
}

/** Banners and sections the customer sees, in admin order, without anything that can't be ordered right now. */
export const home = query({
  args: {},
  handler: async (ctx) => {
    const [banners, sections] = await Promise.all([
      ctx.db.query("homeBanners").withIndex("by_sort").collect(),
      ctx.db.query("homeSections").withIndex("by_sort").collect(),
    ]);
    const shown = (await Promise.all(sections.filter((s) => s.visible).map((s) => resolveSection(ctx, s)))).filter(
      (s) => !isEmpty(s),
    );
    const shownIds = new Set<Id<"homeSections">>(shown.map((s) => s._id));
    const linkFor = async (link: Infer<typeof bannerLink>): Promise<Infer<typeof bannerLink>> => {
      if (link.kind === "shop") return (await ctx.db.get(link.shopId)) === null ? { kind: "none" } : link;
      if (link.kind === "section") return shownIds.has(link.sectionId) ? link : { kind: "none" };
      return link;
    };
    return {
      banners: await Promise.all(
        banners.filter((b) => b.visible).map(async (b) => ({ _id: b._id, imageUrl: b.imageUrl, link: await linkFor(b.link) })),
      ),
      sections: shown,
    };
  },
});

export const adminHome = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const [banners, sections] = await Promise.all([
      ctx.db.query("homeBanners").withIndex("by_sort").collect(),
      ctx.db.query("homeSections").withIndex("by_sort").collect(),
    ]);
    return { banners, sections };
  },
});

/** Resolves to an error message for a rejected upload (which is deleted), or null. */
export const addBanner = mutation({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, { storageId }) => {
    await requireAdmin(ctx);
    const photo = await checkPhoto(ctx, storageId);
    if (photo.kind === "rejected") return photo.message;
    const banners = await ctx.db.query("homeBanners").withIndex("by_sort").collect();
    await ctx.db.insert("homeBanners", {
      imageId: storageId,
      imageUrl: photo.url,
      link: { kind: "none" },
      sortOrder: nextSortOrder(banners),
      visible: false,
    });
    return null;
  },
});

export const updateBanner = mutation({
  args: { bannerId: v.id("homeBanners"), link: v.optional(bannerLink), visible: v.optional(v.boolean()) },
  handler: async (ctx, { bannerId, link, visible }) => {
    await requireAdmin(ctx);
    if ((await ctx.db.get(bannerId)) === null) throw new ConvexError("البانر مش موجود");
    const target = link?.kind === "shop" ? link.shopId : link?.kind === "section" ? link.sectionId : null;
    if (target !== null && (await ctx.db.get(target)) === null) throw new ConvexError("المكان اللي البانر بيفتحه مش موجود");
    await ctx.db.patch(bannerId, {
      ...(link === undefined ? {} : { link }),
      ...(visible === undefined ? {} : { visible }),
    });
  },
});

export const moveBanner = mutation({
  args: { bannerId: v.id("homeBanners"), step },
  handler: async (ctx, { bannerId, step: by }) => {
    await requireAdmin(ctx);
    const pair = swapPair({ rows: await ctx.db.query("homeBanners").withIndex("by_sort").collect(), id: bannerId, by });
    if (pair === null) return;
    const [row, other] = pair;
    await ctx.db.patch(row._id, { sortOrder: other.sortOrder });
    await ctx.db.patch(other._id, { sortOrder: row.sortOrder });
  },
});

export const deleteBanner = mutation({
  args: { bannerId: v.id("homeBanners") },
  handler: async (ctx, { bannerId }) => {
    await requireAdmin(ctx);
    const banner = await ctx.db.get(bannerId);
    if (banner === null) return;
    await ctx.storage.delete(banner.imageId);
    await ctx.db.delete(bannerId);
  },
});

export const createSection = mutation({
  args: { title: v.string(), kind: v.union(v.literal("products"), v.literal("shops")) },
  handler: async (ctx, { title, kind }) => {
    await requireAdmin(ctx);
    const sections = await ctx.db.query("homeSections").withIndex("by_sort").collect();
    return await ctx.db.insert("homeSections", {
      title: cleanTitle(title),
      content: { kind, ids: [] },
      sortOrder: nextSortOrder(sections),
      visible: true,
    });
  },
});

export const updateSection = mutation({
  args: { sectionId: v.id("homeSections"), title: v.optional(v.string()), visible: v.optional(v.boolean()) },
  handler: async (ctx, { sectionId, title, visible }) => {
    await requireAdmin(ctx);
    await getSection(ctx, sectionId);
    await ctx.db.patch(sectionId, {
      ...(title === undefined ? {} : { title: cleanTitle(title) }),
      ...(visible === undefined ? {} : { visible }),
    });
  },
});

export const addSectionEntry = mutation({
  args: { sectionId: v.id("homeSections"), id: v.string() },
  handler: async (ctx, { sectionId, id }) => {
    await requireAdmin(ctx);
    const content = await liveContent(ctx, sectionId);
    if (content.ids.some((entry) => entry === id)) return;
    if (content.ids.length >= MAX_SECTION_ENTRIES) throw new ConvexError(`القسم ياخد ${MAX_SECTION_ENTRIES} بالكتير`);
    const next: SectionContent =
      content.kind === "products"
        ? { kind: "products", ids: [...content.ids, await existingId(ctx, { table: "products", id })] }
        : { kind: "shops", ids: [...content.ids, await existingId(ctx, { table: "shops", id })] };
    await ctx.db.patch(sectionId, { content: next });
  },
});

export const removeSectionEntry = mutation({
  args: { sectionId: v.id("homeSections"), id: v.string() },
  handler: async (ctx, { sectionId, id }) => {
    await requireAdmin(ctx);
    const content = await liveContent(ctx, sectionId);
    await ctx.db.patch(sectionId, { content: editIds(content, (ids) => ids.filter((entry) => entry !== id)) });
  },
});

export const moveSectionEntry = mutation({
  args: { sectionId: v.id("homeSections"), id: v.string(), step },
  handler: async (ctx, { sectionId, id, step: by }) => {
    await requireAdmin(ctx);
    const content = await liveContent(ctx, sectionId);
    await ctx.db.patch(sectionId, { content: editIds(content, (ids) => swapIds({ ids, id, by })) });
  },
});

export const moveSection = mutation({
  args: { sectionId: v.id("homeSections"), step },
  handler: async (ctx, { sectionId, step: by }) => {
    await requireAdmin(ctx);
    const pair = swapPair({ rows: await ctx.db.query("homeSections").withIndex("by_sort").collect(), id: sectionId, by });
    if (pair === null) return;
    const [row, other] = pair;
    await ctx.db.patch(row._id, { sortOrder: other.sortOrder });
    await ctx.db.patch(other._id, { sortOrder: row.sortOrder });
  },
});

export const deleteSection = mutation({
  args: { sectionId: v.id("homeSections") },
  handler: async (ctx, { sectionId }) => {
    await requireAdmin(ctx);
    for (const banner of await ctx.db.query("homeBanners").collect()) {
      if (banner.link.kind === "section" && banner.link.sectionId === sectionId) {
        await ctx.db.patch(banner._id, { link: { kind: "none" } });
      }
    }
    await ctx.db.delete(sectionId);
  },
});
