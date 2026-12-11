import { convexTest } from "convex-test";
import type { FunctionArgs } from "convex/server";
import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";
import { seedTestCatalog } from "./test.catalog";
import { modules } from "./test.setup";

async function setup() {
  const t = convexTest(schema, modules);
  await t.run(seedTestCatalog);
  const ids = await t.run(async (ctx) => {
    const userId = await ctx.db.insert("users", { name: "سارة", phone: "01012345678", role: "customer" });
    const otherId = await ctx.db.insert("users", { name: "علي", phone: "01112345678", role: "customer" });
    const addressId = await ctx.db.insert("addresses", {
      userId, label: "البيت", street: "شارع المدرسة", landmark: "", lastUsedAt: 1,
    });
    const otherAddressId = await ctx.db.insert("addresses", {
      userId: otherId, label: "البيت", street: "شارع النيل", landmark: "", lastUsedAt: 1,
    });
    const shops = await ctx.db.query("shops").collect();
    const products = await ctx.db.query("products").collect();
    const shop = (name: string) => shops.find((s) => s.name === name)!;
    const product = (name: string) => products.find((p) => p.name === name)!._id;
    return {
      userId, addressId, otherAddressId,
      market: shop("ماركت البركة")._id,
      sweets: shop("حلواني الشروق")._id,
      milk: product("لبن كامل الدسم 1 لتر"),
      bread: product("عيش بلدي (5 أرغفة)"),
      basbousa: product("بسبوسة بالقشطة"),
      fries: product("بطاطس"),
    };
  });
  const asUser = t.withIdentity({ subject: `${ids.userId}|session` });
  return { t, asUser, ...ids };
}

type Caller = Awaited<ReturnType<typeof setup>>["asUser"];
type PlaceArgs = Omit<FunctionArgs<typeof api.orders.place>, "expectedTotal">;

async function place(caller: Caller, args: PlaceArgs) {
  const quote = await caller.query(api.orders.quote, { shopId: args.shopId, items: args.items });
  const expectedTotal = quote.kind === "ok" ? quote.subtotal + quote.deliveryFee : 0;
  return await caller.mutation(api.orders.place, { ...args, expectedTotal });
}

const line = (productId: Id<"products">, quantity = 1) => ({ productId, quantity, selections: [] });

describe("orders.quote", () => {
  test("prices the cart from current product data", async () => {
    const { t, asUser, market, milk } = await setup();
    await t.run((ctx) => ctx.db.patch(milk, { price: 50 }));
    expect(await asUser.query(api.orders.quote, { shopId: market, items: [line(milk, 2)] })).toMatchObject({
      kind: "ok", unitPrices: [50], subtotal: 100, paused: false,
    });
  });

  test("explains a removed product instead of blaming the one-shop rule", async () => {
    const { t, asUser, market, milk } = await setup();
    await t.run((ctx) => ctx.db.delete(milk));
    expect(await asUser.query(api.orders.quote, { shopId: market, items: [line(milk)] })).toMatchObject({
      kind: "invalid", message: expect.stringContaining("اتشال"),
    });
  });
});

describe("orders.place", () => {
  test("charges the single delivery fee, refuses while delivery is paused or the total moved", async () => {
    const { t, asUser, market, addressId, milk, bread } = await setup();
    const args = { shopId: market, addressId, note: " بسرعة ", items: [line(milk, 2), line(bread)] };
    const orderId = await place(asUser, args);
    const order = await asUser.query(api.orders.get, { orderId });
    expect(order).toMatchObject({
      subtotal: 94, deliveryFee: 10, total: 104, payment: "cod", status: "created", note: "بسرعة",
      address: { label: "البيت", street: "شارع المدرسة" }, customerPhone: "01012345678",
    });
    expect(order?.history).toHaveLength(1);

    const settings = await t.run(async (ctx) => (await ctx.db.query("deliverySettings").first())!._id);
    await t.run((ctx) => ctx.db.patch(settings, { paused: true }));
    await expect(place(asUser, args)).rejects.toThrow("التوصيل واقف");

    await t.run((ctx) => ctx.db.patch(settings, { paused: false, fee: 15 }));
    await expect(asUser.mutation(api.orders.place, { ...args, expectedTotal: 104 })).rejects.toThrow("الإجمالي اتغير");
  });

  test("keeps each dish's note on its own order item", async () => {
    const { asUser, market, addressId, milk } = await setup();
    const items = [{ ...line(milk), note: "  من غير سكر " }, line(milk, 2)];
    const orderId = await place(asUser, { shopId: market, addressId, note: "", items });
    const order = await asUser.query(api.orders.get, { orderId });
    expect(order?.items.map((i) => [i.quantity, i.note])).toEqual([[1, "من غير سكر"], [2, undefined]]);
  });

  test("rejects items from another shop", async () => {
    const { asUser, market, addressId, milk, fries } = await setup();
    await expect(
      place(asUser, { shopId: market, addressId, note: "", items: [line(milk), line(fries)] }),
    ).rejects.toThrow("محل واحد");
  });

  test("rejects a closed (paused) shop", async () => {
    const { asUser, sweets, addressId, basbousa } = await setup();
    await expect(
      place(asUser, { shopId: sweets, addressId, note: "", items: [line(basbousa)] }),
    ).rejects.toThrow("واقف");
  });

  test("rejects a shop outside its hours", async () => {
    const { t, asUser, market, addressId, milk } = await setup();
    await t.run((ctx) => ctx.db.patch(market, { hours: [] }));
    await expect(
      place(asUser, { shopId: market, addressId, note: "", items: [line(milk)] }),
    ).rejects.toThrow("مقفول");
  });

  test("places an order under a shop's stored minimum", async () => {
    const { t, asUser, market, addressId, bread } = await setup();
    await t.run((ctx) => ctx.db.patch(market, { minOrder: 100 }));
    await expect(place(asUser, { shopId: market, addressId, note: "", items: [line(bread)] })).resolves.toBeTruthy();
  });

  test("rejects someone else's address and bad quantities", async () => {
    const { asUser, market, addressId, otherAddressId, milk } = await setup();
    await expect(
      place(asUser, { shopId: market, addressId: otherAddressId, note: "", items: [line(milk)] }),
    ).rejects.toThrow("العنوان");
    await expect(
      place(asUser, { shopId: market, addressId, note: "", items: [line(milk, 0.5)] }),
    ).rejects.toThrow("كمية");
  });

  test("other users can't read the order", async () => {
    const { t, asUser, market, addressId, milk } = await setup();
    const orderId = await place(asUser, { shopId: market, addressId, note: "", items: [line(milk)] });
    const otherId = await t.run(async (ctx) => (await ctx.db.query("users").collect())[1]._id);
    expect(await t.withIdentity({ subject: `${otherId}|s` }).query(api.orders.get, { orderId })).toBeNull();
  });
});

describe("orders.cancel", () => {
  test("customers can cancel while the order is created, not after it's confirmed", async () => {
    const { t, asUser, market, addressId, milk } = await setup();
    const first = await place(asUser, { shopId: market, addressId, note: "", items: [line(milk)] });
    await asUser.mutation(api.orders.cancel, { orderId: first });
    expect((await asUser.query(api.orders.get, { orderId: first }))?.status).toBe("cancelled");
    await expect(asUser.mutation(api.orders.cancel, { orderId: first })).rejects.toThrow("اتلغى قبل كده");

    const second = await place(asUser, { shopId: market, addressId, note: "", items: [line(milk)] });
    await t.run((ctx) => ctx.db.patch(second, { status: "confirmed" }));
    await expect(asUser.mutation(api.orders.cancel, { orderId: second })).rejects.toThrow("مينفعش");
  });

  test("other users can't cancel someone's order", async () => {
    const { t, asUser, market, addressId, milk } = await setup();
    const orderId = await place(asUser, { shopId: market, addressId, note: "", items: [line(milk)] });
    const otherId = await t.run(async (ctx) => (await ctx.db.query("users").collect())[1]._id);
    await expect(
      t.withIdentity({ subject: `${otherId}|s` }).mutation(api.orders.cancel, { orderId }),
    ).rejects.toThrow("غير موجود");
  });
});
