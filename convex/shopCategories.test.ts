import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api, internal } from "./_generated/api";
import schema from "./schema";
import { modules } from "./test.setup";

async function setup() {
  const t = convexTest(schema, modules);
  await t.mutation(internal.seed.run, {});
  const ids = await t.run(async (ctx) => {
    const adminId = await ctx.db.insert("users", { name: "مدير", phone: "01112345678", role: "admin" });
    const customerId = await ctx.db.insert("users", { name: "سارة", phone: "01012345678", role: "customer" });
    const sections = await ctx.db.query("categories").collect();
    const restaurants = sections.find((row) => row.name === "المطاعم")!;
    const pharmacies = sections.find((row) => row.name === "الصيدليات")!;
    const shops = await ctx.db.query("shops").collect();
    const gohar = shops.find((shop) => shop.name === "جوهر")!;
    const volcano = shops.find((shop) => shop.name === "فولكانو")!;
    const pharmacy = shops.find((shop) => shop.categoryId === pharmacies._id)!;
    const pizza = await ctx.db
      .query("shopCategories")
      .withIndex("by_section", (q) => q.eq("sectionId", restaurants._id))
      .filter((q) => q.eq(q.field("name"), "Pizza"))
      .first();
    return {
      adminId,
      customerId,
      restaurantsId: restaurants._id,
      restaurantsSlug: restaurants.slug!,
      pharmaciesId: pharmacies._id,
      pharmaciesSlug: pharmacies.slug!,
      goharId: gohar._id,
      volcanoId: volcano._id,
      pharmacyId: pharmacy._id,
      pizzaId: pizza?._id,
    };
  });
  return {
    t,
    ...ids,
    asAdmin: t.withIdentity({ subject: `${ids.adminId}|s` }),
    asCustomer: t.withIdentity({ subject: `${ids.customerId}|s` }),
  };
}

test("Pizza is a shop category under المطاعم and shows only جوهر and فولكانو", async () => {
  const {
    t,
    asAdmin,
    asCustomer,
    restaurantsId,
    restaurantsSlug,
    pharmaciesSlug,
    goharId,
    volcanoId,
    pharmacyId,
    pizzaId,
  } = await setup();

  const pizza = await t.run((ctx) => ctx.db.get(pizzaId!));
  expect(pizza).toMatchObject({ name: "Pizza", slug: "pizza", sectionId: restaurantsId });

  // It appears on the المطاعم shops page only, and never among the home sections.
  const restaurantCategories = await t.query(api.shopCategories.listBySectionSlug, {
    sectionSlug: restaurantsSlug,
  });
  expect(restaurantCategories.map((row) => row.name)).toEqual(["Pizza"]);
  expect(
    await t.query(api.shopCategories.listBySectionSlug, { sectionSlug: pharmaciesSlug }),
  ).toEqual([]);
  expect((await t.query(api.catalog.categories, {})).some((row) => row.name === "Pizza")).toBe(
    false,
  );

  // Selecting Pizza filters the shops list to its two linked shops.
  const filtered = await t.query(api.catalog.shopsByCategorySlug, {
    categorySlug: restaurantsSlug,
    shopCategorySlug: "pizza",
  });
  expect(filtered.map((shop) => shop.name).sort()).toEqual(["فولكانو", "جوهر"].sort());

  // Without a shop-category selection the whole section is still listed.
  const all = await t.query(api.catalog.shopsByCategorySlug, { categorySlug: restaurantsSlug });
  expect(all.map((shop) => shop.name)).toEqual(expect.arrayContaining(["جوهر", "فولكانو"]));
  expect(all.map((shop) => shop.name)).not.toContain("صيدلية الشفاء");

  // A shop from another section can't be linked to this category.
  await expect(
    asAdmin.mutation(api.shopCategories.create, {
      name: "Pizza 2",
      emoji: "🍕",
      sectionId: restaurantsId,
      shopIds: [pharmacyId],
    }),
  ).rejects.toThrow("نفس القسم");

  // Only admins can manage shop categories.
  await expect(
    asCustomer.mutation(api.shopCategories.remove, { shopCategoryId: pizzaId! }),
  ).rejects.toThrow("غير مصرح");
});

test("moving a shop category to another section moves its shops page entry", async () => {
  const { t, asAdmin, restaurantsId, restaurantsSlug, pharmaciesId, pharmaciesSlug, goharId, pharmacyId } =
    await setup();

  const pizzaId = await asAdmin.mutation(api.shopCategories.create, {
    name: "Pizza Test",
    emoji: "🍕",
    sectionId: restaurantsId,
    shopIds: [goharId],
  });

  await asAdmin.mutation(api.shopCategories.update, {
    shopCategoryId: pizzaId,
    sectionId: pharmaciesId,
    shopIds: [pharmacyId],
  });

  expect(
    (await t.query(api.shopCategories.listBySectionSlug, { sectionSlug: restaurantsSlug })).map(
      (row) => row.name,
    ),
  ).toEqual(["Pizza"]);
  expect(
    (await t.query(api.shopCategories.listBySectionSlug, { sectionSlug: pharmaciesSlug })).map(
      (row) => row.name,
    ),
  ).toEqual(["Pizza Test"]);

  const filtered = await t.query(api.catalog.shopsByCategorySlug, {
    categorySlug: pharmaciesSlug,
    shopCategorySlug: "pizza-test",
  });
  expect(filtered.map((shop) => shop.name)).toEqual(["صيدلية الشفاء"]);
});
