import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { seedTestCatalog } from "./test.catalog";
import { modules } from "./test.setup";

async function setup() {
  const t = convexTest(schema, modules);
  await t.run(seedTestCatalog);
  const ids = await t.run(async (ctx) => {
    const userId = await ctx.db.insert("users", { name: "سارة", phone: "01012345678", role: "customer" });
    const otherId = await ctx.db.insert("users", { name: "علي", phone: "01112345678", role: "customer" });
    const address = (label: string, lastUsedAt: number) =>
      ctx.db.insert("addresses", { userId, label, street: `عنوان ${label}`, landmark: "", lastUsedAt });
    return {
      userId,
      otherId,
      home: await address("البيت", 100),
      work: await address("الشغل", 300),
      family: await address("بيت العيلة", 200),
    };
  });
  return {
    t,
    asUser: t.withIdentity({ subject: `${ids.userId}|s` }),
    asOther: t.withIdentity({ subject: `${ids.otherId}|s` }),
    ...ids,
  };
}

test("deleting the selected address selects the most recently used other, and undo brings it back", async () => {
  const { asUser, home, work, family } = await setup();
  const labels = async () => (await asUser.query(api.addresses.mine, {})).map((a) => a.label);
  expect(await labels()).toEqual(["الشغل", "بيت العيلة", "البيت"]);

  const deleted = (await asUser.query(api.addresses.mine, {}))[0];
  await asUser.mutation(api.addresses.remove, { addressId: work });
  expect(await labels()).toEqual(["بيت العيلة", "البيت"]);

  const { _id, _creationTime, userId, ...fields } = deleted;
  await asUser.mutation(api.addresses.restore, fields);
  expect(await labels()).toEqual(["الشغل", "بيت العيلة", "البيت"]);

  await asUser.mutation(api.addresses.remove, { addressId: family });
  await asUser.mutation(api.addresses.remove, { addressId: home });
  const [restored] = await asUser.query(api.addresses.mine, {});
  await asUser.mutation(api.addresses.remove, { addressId: restored._id });
  expect(await labels()).toEqual([]);
});

test("signed-out callers can't place orders, and nobody reads or changes another customer's addresses", async () => {
  const { t, asOther, home } = await setup();
  const { market, milk } = await t.run(async (ctx) => ({
    market: (await ctx.db.query("shops").collect()).find((s) => s.name === "ماركت البركة")!._id,
    milk: (await ctx.db.query("products").collect()).find((p) => p.name === "لبن كامل الدسم 1 لتر")!._id,
  }));
  await expect(
    t.mutation(api.orders.place, {
      shopId: market, addressId: home, note: "", items: [{ productId: milk, quantity: 3, selections: [] }], expectedTotal: 0,
    }),
  ).rejects.toThrow("سجل الدخول");
  expect(await t.query(api.addresses.mine, {})).toEqual([]);
  expect(await asOther.query(api.addresses.mine, {})).toEqual([]);
  await expect(asOther.mutation(api.addresses.select, { addressId: home })).rejects.toThrow("غير موجود");
  await expect(asOther.mutation(api.addresses.remove, { addressId: home })).rejects.toThrow("غير موجود");
  await expect(
    asOther.mutation(api.addresses.update, { addressId: home, label: "البيت", street: "شارع تاني", landmark: "" }),
  ).rejects.toThrow("غير موجود");
});
