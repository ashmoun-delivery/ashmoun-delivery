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
    const zone = (await ctx.db.query("zones").first())!;
    const shop = (await ctx.db.query("shops").first())!;
    const product = (await ctx.db.query("products").first())!;
    return { adminId, customerId, zoneId: zone._id, shopId: shop._id, productId: product._id };
  });
  return {
    t,
    asAdmin: t.withIdentity({ subject: `${ids.adminId}|s` }),
    asCustomer: t.withIdentity({ subject: `${ids.customerId}|s` }),
    ...ids,
  };
}

test("admins edit zone fees, pause shops and change products; inactive zones disappear for customers", async () => {
  const { t, asAdmin, asCustomer, zoneId, shopId, productId } = await setup();
  await asAdmin.mutation(api.adminCatalog.updateZone, { zoneId, deliveryFee: 12 });
  await asAdmin.mutation(api.adminCatalog.updateZone, { zoneId, active: false });
  await asAdmin.mutation(api.adminCatalog.setShopPaused, { shopId, paused: true });
  await asAdmin.mutation(api.adminCatalog.updateProduct, { productId, price: 99 });
  await asAdmin.mutation(api.adminCatalog.updateProduct, { productId, available: false });
  const [zone, shop, product] = await t.run(async (ctx) =>
    Promise.all([ctx.db.get(zoneId), ctx.db.get(shopId), ctx.db.get(productId)]),
  );
  expect([zone?.deliveryFee, zone?.active, shop?.paused, product?.price, product?.available]).toEqual([12, false, true, 99, false]);
  expect((await asCustomer.query(api.zones.list, {})).some((z) => z._id === zoneId)).toBe(false);
});

test("rejects bad values and non-admins", async () => {
  const { asAdmin, asCustomer, zoneId, productId } = await setup();
  await expect(asAdmin.mutation(api.adminCatalog.updateZone, { zoneId, deliveryFee: -5 })).rejects.toThrow();
  await expect(asAdmin.mutation(api.adminCatalog.updateProduct, { productId, price: 0 })).rejects.toThrow();
  await expect(asCustomer.mutation(api.adminCatalog.updateZone, { zoneId, deliveryFee: 10 })).rejects.toThrow("غير مصرح");
});

test("admins add, rename and delete categories", async () => {
  const { t, asAdmin, asCustomer } = await setup();
  const categoryId = await asAdmin.mutation(api.adminCatalog.createCategory, { name: "سوشي", emoji: "🍣" });
  expect(await t.run((ctx) => ctx.db.get(categoryId))).toMatchObject({ name: "سوشي", emoji: "🍣" });

  await asAdmin.mutation(api.adminCatalog.updateCategory, { categoryId, name: "سوشي ورمين", emoji: "🍱" });
  expect(await t.run((ctx) => ctx.db.get(categoryId))).toMatchObject({ name: "سوشي ورمين", emoji: "🍱" });

  await asAdmin.mutation(api.adminCatalog.deleteCategory, { categoryId });
  expect(await t.run((ctx) => ctx.db.get(categoryId))).toBeNull();

  // Only admins can manage categories.
  await expect(asCustomer.mutation(api.adminCatalog.createCategory, { name: "كشري", emoji: "🍲" })).rejects.toThrow("غير مصرح");
});

test("a category that still has shops can't be deleted", async () => {
  const { t, asAdmin, shopId } = await setup();
  const shop = await t.run((ctx) => ctx.db.get(shopId));
  await expect(
    asAdmin.mutation(api.adminCatalog.deleteCategory, { categoryId: shop!.categoryId }),
  ).rejects.toThrow("محلات");
});

test("a price can't drop below what discount options subtract", async () => {
  const { t, asAdmin } = await setup();
  const burger = await t.run(async (ctx) => (await ctx.db.query("products").collect()).find((p) => p.name === "كلاسيك برجر")!._id);
  await t.run((ctx) =>
    ctx.db.patch(burger, {
      optionGroups: [
        { key: "d", name: "خصم", min: 0, max: 2, options: [{ key: "a", name: "أ", priceDelta: -40 }, { key: "b", name: "ب", priceDelta: -40 }] },
      ],
    }),
  );
  await expect(asAdmin.mutation(api.adminCatalog.updateProduct, { productId: burger, price: 50 })).rejects.toThrow("80");
  await asAdmin.mutation(api.adminCatalog.updateProduct, { productId: burger, price: 90 });
});
