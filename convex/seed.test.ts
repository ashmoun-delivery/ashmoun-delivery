import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { internal } from "./_generated/api";
import schema from "./schema";
import { modules } from "./test.setup";

test("seeding a deployment without a catalog keeps Home content an admin already made", async () => {
  const t = convexTest(schema, modules);
  const bannerId = await t.run(async (ctx) => {
    const imageId = await ctx.storage.store(new Blob(["banner"]));
    return await ctx.db.insert("homeBanners", { imageId, imageUrl: "https://x/banner.jpg", link: { kind: "none" }, sortOrder: 0, visible: true });
  });

  expect(await t.mutation(internal.seed.replaceSeed, { replace: false, images: [] })).toBe("seeded");

  await t.run(async (ctx) => {
    const banners = await ctx.db.query("homeBanners").collect();
    expect(banners.map((b) => b._id)).toEqual([bannerId]);
    expect(await ctx.storage.getUrl(banners[0]!.imageId)).not.toBeNull();
    expect(await ctx.db.query("homeSections").first()).toBeNull();
    expect(await ctx.db.query("categories").first()).not.toBeNull();
  });
});
