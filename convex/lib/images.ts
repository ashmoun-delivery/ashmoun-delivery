import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";

// Images uploaded to Convex file storage are stored as `_storage` ids (see the
// shops and categories tables). Resolve them on read so clients keep receiving a
// plain `imageUrl` string that <Image> can render. Falls back to the external
// `imageUrl` when there is no stored file (or it was deleted).
async function storedImageUrl(
  ctx: QueryCtx,
  storageId: Id<"_storage"> | undefined,
  fallbackUrl: string | undefined,
): Promise<string | undefined> {
  if (storageId === undefined) return fallbackUrl;
  return (await ctx.storage.getUrl(storageId)) ?? fallbackUrl;
}

export async function withShopImage(
  ctx: QueryCtx,
  shop: Doc<"shops">,
): Promise<Doc<"shops">> {
  const imageUrl = await storedImageUrl(ctx, shop.imageStorageId, shop.imageUrl);
  return imageUrl === shop.imageUrl ? shop : { ...shop, imageUrl };
}

export async function withCategoryImage(
  ctx: QueryCtx,
  category: Doc<"categories">,
): Promise<Doc<"categories">> {
  const imageUrl = await storedImageUrl(ctx, category.imageStorageId, category.imageUrl);
  return imageUrl === category.imageUrl ? category : { ...category, imageUrl };
}
