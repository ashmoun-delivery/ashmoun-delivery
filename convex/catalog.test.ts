import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { seedTestCatalog } from "./test.catalog";
import { modules } from "./test.setup";

test("a signed-out caller reads the catalog but cannot reach admin functions", async () => {
  const t = convexTest(schema, modules);
  await t.run(seedTestCatalog);
  const shops = await t.query(api.catalog.shops, {});
  expect(shops.length).toBeGreaterThan(0);
  expect(await t.query(api.catalog.categories, {})).not.toHaveLength(0);
  expect((await t.query(api.catalog.shop, { shopId: shops[0]._id }))?.sections).not.toHaveLength(0);
  expect(await t.query(api.catalog.dishes, {})).not.toHaveLength(0);
  await expect(t.mutation(api.adminCatalog.setShopPaused, { shopId: shops[0]._id, paused: true })).rejects.toThrow("سجل الدخول");
  await expect(t.mutation(api.adminCatalog.generatePhotoUploadUrl, {})).rejects.toThrow("سجل الدخول");
});

test("missing or malformed ids return null instead of throwing", async () => {
  const t = convexTest(schema, modules);
  expect(await t.query(api.catalog.shop, { shopId: "not-an-id" })).toBeNull();
  expect(await t.query(api.catalog.product, { productId: "not-an-id" })).toBeNull();
  expect(await t.query(api.catalog.shops, { categoryId: "not-an-id" })).toEqual([]);
});
