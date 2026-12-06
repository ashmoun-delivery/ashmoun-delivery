import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api, internal } from "./_generated/api";
import schema from "./schema";
import { modules } from "./test.setup";

async function setup() {
  const t = convexTest(schema, modules);
  await t.mutation(internal.seed.run, {});
  const ids = await t.run(async (ctx) => {
    const userId = await ctx.db.insert("users", {
      name: "سارة",
      phone: "01012345678",
      role: "customer",
    });
    const zones = await ctx.db.query("zones").collect();
    const zone = zones.find((z) => z.name === "بركة السبع")!;
    const addressId = await ctx.db.insert("addresses", {
      userId,
      zoneId: zone._id,
      label: "البيت",
      street: "شارع المدرسة",
      landmark: "",
      isDefault: true,
    });
    const shops = await ctx.db.query("shops").collect();
    const pharmacy = shops.find((s) => s.name === "صيدلية الشفاء")!;
    return {
      userId,
      addressId,
      zoneId: zone._id,
      pharmacyId: pharmacy._id,
      pharmacyName: pharmacy.name,
    };
  });
  const asUser = t.withIdentity({ subject: `${ids.userId}|session` });
  return { t, asUser, ...ids };
}

async function storeImage(t: ReturnType<typeof convexTest>) {
  return await t.run((ctx) =>
    ctx.storage.store(new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], { type: "image/png" })),
  );
}

describe("orders.placeSpecial", () => {
  test("stores a typed request as a special order in the orders table", async () => {
    const { asUser, userId, addressId } = await setup();
    const order = await asUser.mutation(api.orders.placeSpecial, {
      description: "  عايز دواء للضغط  ",
      addressId,
      customerName: "سارة",
      customerPhone: "01012345678",
    });

    expect(order).toMatchObject({
      kind: "special",
      description: "عايز دواء للضغط",
      shopName: "طلب خاص",
      items: [],
      status: "created",
      subtotal: 0,
      deliveryFee: 15,
      total: 15,
      payment: "cod",
      userId,
      customerName: "سارة",
      customerPhone: "01012345678",
      address: { zoneName: "بركة السبع", street: "شارع المدرسة" },
    });
    expect(order?.shopId).toBeUndefined();
    expect(order?.imageStorageId).toBeUndefined();
  });

  test("stores a captured/sent image and returns its URL", async () => {
    const { t, asUser, addressId } = await setup();
    const imageStorageId = await storeImage(t);

    const order = await asUser.mutation(api.orders.placeSpecial, {
      description: "",
      imageStorageId,
      addressId,
      customerName: "سارة",
      customerPhone: "01012345678",
    });
    expect(order?.imageStorageId).toBe(imageStorageId);

    const fetched = await asUser.query(api.orders.get, { orderId: order!._id });
    expect(fetched?.imageUrl).toBeTruthy();
  });

  test("uploads a base64 image through the storage action", async () => {
    const { asUser, addressId } = await setup();
    // 1x1 transparent PNG.
    const imageBase64 =
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

    const imageStorageId = await asUser.action(api.pharmacyRequests.uploadImage, {
      imageBase64,
      imageMimeType: "image/png",
    });
    expect(imageStorageId).toBeTruthy();

    const order = await asUser.mutation(api.orders.placeSpecial, {
      description: "",
      imageStorageId,
      addressId,
      customerName: "سارة",
      customerPhone: "01012345678",
    });
    expect(order?.imageStorageId).toBe(imageStorageId);

    const fetched = await asUser.query(api.orders.get, { orderId: order!._id });
    expect(fetched?.imageUrl).toBeTruthy();
  });

  test("stores text and image together for a pharmacy shop", async () => {
    const { t, asUser, addressId, pharmacyId, pharmacyName } = await setup();
    const imageStorageId = await storeImage(t);

    const order = await asUser.mutation(api.orders.placeSpecial, {
      shopId: pharmacyId,
      description: "روشتة الغسيل الكلوي",
      imageStorageId,
      addressId,
      customerName: "سارة",
      customerPhone: "01012345678",
    });

    expect(order).toMatchObject({
      kind: "special",
      shopId: pharmacyId,
      shopName: pharmacyName,
      description: "روشتة الغسيل الكلوي",
      imageStorageId,
    });
  });

  test("pickup requests have no address and no delivery fee", async () => {
    const { asUser } = await setup();
    const order = await asUser.mutation(api.orders.placeSpecial, {
      description: "هستلم من الفرع",
      fulfillment: "pickup",
      customerName: "سارة",
      customerPhone: "01012345678",
    });
    expect(order?.fulfillment).toBe("pickup");
    expect(order?.address).toBeUndefined();
    expect(order?.deliveryFee).toBe(0);
    expect(order?.total).toBe(0);
  });

  test("guests can place a special order to a typed zone and street", async () => {
    const { t, zoneId } = await setup();
    const order = await t.mutation(api.orders.placeSpecial, {
      description: "طلب زائر",
      zoneId,
      street: "شارع السوق، عمارة 4",
      customerName: "زائر",
      customerPhone: "01000000000",
    });
    expect(order?.userId).toBeUndefined();
    expect(order).toMatchObject({
      kind: "special",
      shopName: "طلب خاص",
      deliveryFee: 15,
      address: { zoneName: "بركة السبع", street: "شارع السوق، عمارة 4" },
    });
  });

  test("the cart tab and a pharmacy both write to the same orders table", async () => {
    const { t, asUser, addressId, pharmacyId } = await setup();
    await asUser.mutation(api.orders.placeSpecial, {
      description: "طلب من صفحة الطلب الخاص",
      addressId,
      customerName: "سارة",
      customerPhone: "01012345678",
    });
    await asUser.mutation(api.orders.placeSpecial, {
      shopId: pharmacyId,
      description: "طلب من الصيدلية",
      addressId,
      customerName: "سارة",
      customerPhone: "01012345678",
    });

    const rows = await t.run((ctx) => ctx.db.query("orders").collect());
    expect(rows).toHaveLength(2);
    expect(rows.map((row) => row.kind)).toEqual(["special", "special"]);
    expect(rows.every((row) => row.items.length === 0)).toBe(true);
  });

  test("requires text or an image, a valid phone, and a short description", async () => {
    const { asUser, addressId } = await setup();
    await expect(
      asUser.mutation(api.orders.placeSpecial, {
        description: "   ",
        addressId,
        customerName: "سارة",
        customerPhone: "01012345678",
      }),
    ).rejects.toThrow("الرجاء");
    await expect(
      asUser.mutation(api.orders.placeSpecial, {
        description: "x".repeat(501),
        addressId,
        customerName: "سارة",
        customerPhone: "01012345678",
      }),
    ).rejects.toThrow("أقل");
    await expect(
      asUser.mutation(api.orders.placeSpecial, {
        description: "دواء",
        addressId,
        customerName: "سارة",
        customerPhone: "0100",
      }),
    ).rejects.toThrow("جوال");
  });

  test("special orders show up in the customer's orders list", async () => {
    const { asUser, addressId } = await setup();
    await asUser.mutation(api.orders.placeSpecial, {
      description: "طلب خاص",
      addressId,
      customerName: "سارة",
      customerPhone: "01012345678",
    });
    const mine = await asUser.query(api.orders.mine);
    expect(mine.some((order) => order.kind === "special")).toBe(true);
  });
});
