import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { modules } from "./test.setup";

const CUSTOMER_PHONE = "01012345678";

async function setup() {
  const t = convexTest(schema, modules);
  const ids = await t.run(async (ctx) => {
    const customerId = await ctx.db.insert("users", {
      name: "سارة",
      phone: CUSTOMER_PHONE,
      role: "customer",
    });
    const adminId = await ctx.db.insert("users", {
      name: "مدير",
      phone: "01112345678",
      role: "admin",
    });
    const guestOrderId = await ctx.db.insert("orders", {
      kind: "special",
      shopName: "طلب خاص",
      fulfillment: "delivery",
      customerName: "سارة",
      customerPhone: CUSTOMER_PHONE,
      items: [],
      note: "",
      description: "دواء للضغط",
      subtotal: 0,
      deliveryFee: 0,
      total: 0,
      payment: "cod",
      status: "created",
      history: [{ status: "created", at: Date.now() }],
    });
    const unknownPhoneOrderId = await ctx.db.insert("orders", {
      kind: "special",
      shopName: "طلب خاص",
      fulfillment: "delivery",
      customerName: "زائر",
      customerPhone: "01099999999",
      items: [],
      note: "",
      description: "طلب زائر",
      subtotal: 0,
      deliveryFee: 0,
      total: 0,
      payment: "cod",
      status: "created",
      history: [{ status: "created", at: Date.now() }],
    });
    return { customerId, adminId, guestOrderId, unknownPhoneOrderId };
  });
  return {
    t,
    ...ids,
    asAdmin: t.withIdentity({ subject: `${ids.adminId}|s` }),
    asCustomer: t.withIdentity({ subject: `${ids.customerId}|s` }),
  };
}

describe("admin.linkOrderToAccount", () => {
  test("links a guest order to the account with the same phone", async () => {
    const { t, asAdmin, asCustomer, customerId, guestOrderId } = await setup();

    const result = await asAdmin.mutation(api.admin.linkOrderToAccount, { orderId: guestOrderId });
    expect(result).toEqual({ userId: customerId, userName: "سارة" });

    const order = await t.run((ctx) => ctx.db.get(guestOrderId));
    expect(order?.userId).toBe(customerId);
    expect(order?.history.at(-1)?.status).toBe("claimed");
    expect(order?.history.at(-1)?.by).toBeTruthy();

    // The customer now sees the order in their account.
    const seen = await asCustomer.query(api.orders.get, { orderId: guestOrderId });
    expect(seen?.userId).toBe(customerId);
  });

  test("rejects when no account uses the order's phone", async () => {
    const { asAdmin, unknownPhoneOrderId } = await setup();
    await expect(
      asAdmin.mutation(api.admin.linkOrderToAccount, { orderId: unknownPhoneOrderId }),
    ).rejects.toThrow("لا يوجد حساب");
  });

  test("rejects an order that is already linked", async () => {
    const { asAdmin, guestOrderId } = await setup();
    await asAdmin.mutation(api.admin.linkOrderToAccount, { orderId: guestOrderId });
    await expect(
      asAdmin.mutation(api.admin.linkOrderToAccount, { orderId: guestOrderId }),
    ).rejects.toThrow("بالفعل");
  });

  test("customers cannot link orders", async () => {
    const { asCustomer, guestOrderId } = await setup();
    await expect(
      asCustomer.mutation(api.admin.linkOrderToAccount, { orderId: guestOrderId }),
    ).rejects.toThrow("غير مصرح");
  });
});
