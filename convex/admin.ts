import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation, mutation, query } from "./_generated/server";
import { etaMinutes, extraShopsCharge, readDelivery } from "./lib/delivery";
import { normalizeOrder } from "./lib/orders";
import { normalizePhone } from "./lib/phone";
import { activeStatuses, canTransition, doneStatuses, orderStatus, statusLabels } from "./lib/orderStatus";
import { requireAdmin } from "./lib/session";

export const orders = query({
  args: { view: v.union(v.literal("active"), v.literal("done")) },
  handler: async (ctx, { view }) => {
    await requireAdmin(ctx);
    if (view === "active") {
      const groups = await Promise.all(
        activeStatuses.map((status) =>
          ctx.db
            .query("orders")
            .withIndex("by_status", (q) => q.eq("status", status))
            .collect(),
        ),
      );
      return groups
        .flat()
        .sort((a, b) => a._creationTime - b._creationTime)
        .map(normalizeOrder);
    }
    const groups = await Promise.all(
      doneStatuses.map((status) =>
        ctx.db
          .query("orders")
          .withIndex("by_status", (q) => q.eq("status", status))
          .order("desc")
          .take(100),
      ),
    );
    return groups
      .flat()
      .sort((a, b) => b._creationTime - a._creationTime)
      .slice(0, 100)
      .map(normalizeOrder);
  },
});

export const order = query({
  args: { orderId: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const orderId = ctx.db.normalizeId("orders", args.orderId);
    const order = orderId === null ? null : await ctx.db.get(orderId);
    return order === null ? null : normalizeOrder(order);
  },
});

export const setStatus = mutation({
  args: { orderId: v.id("orders"), status: orderStatus, driverId: v.optional(v.id("drivers")) },
  handler: async (ctx, { orderId, status, driverId }) => {
    const admin = await requireAdmin(ctx);
    const order = await ctx.db.get(orderId);
    if (order === null) throw new ConvexError("الطلب غير موجود");
    if (!canTransition(order.status, status)) throw new ConvexError("مينفعش تنقل الطلب للحالة دي");

    let driver = order.driver;
    if (status === "with_driver") {
      const chosen = driverId === undefined ? null : await ctx.db.get(driverId);
      if (chosen === null || !chosen.active) throw new ConvexError("اختار مندوب");
      driver = { name: chosen.name, phone: chosen.phone };
    }
    await ctx.db.patch(order._id, {
      status,
      driver,
      history: [...order.history, { status, at: Date.now(), by: admin._id }],
    });
    await ctx.scheduler.runAfter(0, internal.push.notifyCustomer, {
      orderId: order._id,
      body: `حالة طلبك: ${statusLabels[status]}`,
    });
  },
});

export const removeShop = mutation({
  args: { orderId: v.id("orders"), shopId: v.id("shops") },
  handler: async (ctx, { orderId, shopId }) => {
    const admin = await requireAdmin(ctx);
    const doc = await ctx.db.get(orderId);
    if (doc === null) throw new ConvexError("الطلب غير موجود");
    if (doc.status !== "created" && doc.status !== "confirmed") {
      throw new ConvexError("مينفعش تشيل محل بعد ما الطلب خرج مع المندوب أو خلص");
    }
    const order = normalizeOrder(doc);
    const removed = order.shops.find((s) => s.shopId === shopId);
    if (removed === undefined) throw new ConvexError("المحل ده مش في الطلب");
    if (order.shops.length === 1) throw new ConvexError("ده آخر محل في الطلب، الغي الطلب بدل ما تشيله");

    const shops = order.shops.filter((s) => s.shopId !== shopId);
    const items = order.items.filter((i) => i.shopId !== shopId);
    const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const kept = await Promise.all(shops.map((s) => ctx.db.get(s.shopId)));
    const delivery = await readDelivery(ctx);
    await ctx.db.patch(order._id, {
      shops,
      items,
      subtotal,
      total: subtotal + order.deliveryFee + extraShopsCharge(order.extraShopFee, shops.length),
      etaMinutes: etaMinutes(kept.filter((s) => s !== null), delivery.minutes),
      removedShops: [...order.removedShops, { shopId, name: removed.name, at: Date.now(), by: admin._id }],
    });
    await ctx.scheduler.runAfter(0, internal.push.notifyCustomer, {
      orderId: order._id,
      body: `شلنا ${removed.name} من طلبك، والإجمالي اتعدل`,
    });
  },
});

export const drivers = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.db.query("drivers").collect();
  },
});

/** The phones of the drivers who are on a running order of either kind. */
export const busyDriverPhones = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const groups = await Promise.all(
      (["orders", "specialOrders"] as const).flatMap((table) =>
        activeStatuses.map((status) => ctx.db.query(table).withIndex("by_status", (q) => q.eq("status", status)).collect()),
      ),
    );
    return [...new Set(groups.flat().flatMap(({ driver }) => driver?.phone ?? []))];
  },
});

export const addDriver = mutation({
  args: { name: v.string(), phone: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const name = args.name.trim();
    const phone = normalizePhone(args.phone);
    if (name.length < 2) throw new ConvexError("اكتب اسم المندوب");
    if (!phone) throw new ConvexError("رقم الموبايل غير صحيح");
    const drivers = await ctx.db.query("drivers").collect();
    if (drivers.some((d) => d.phone === phone)) throw new ConvexError("فيه مندوب بالرقم ده قبل كده");
    return await ctx.db.insert("drivers", { name, phone, active: true });
  },
});

export const setDriverActive = mutation({
  args: { driverId: v.id("drivers"), active: v.boolean() },
  handler: async (ctx, { driverId, active }) => {
    await requireAdmin(ctx);
    await ctx.db.patch(driverId, { active });
  },
});

// Bootstrap: pnpm exec convex run admin:promote '{"phone":"01xxxxxxxxx"}'
export const promote = internalMutation({
  args: { phone: v.string() },
  handler: async (ctx, args) => {
    const phone = normalizePhone(args.phone);
    const user =
      phone === null ? null : await ctx.db.query("users").withIndex("phone", (q) => q.eq("phone", phone)).unique();
    if (user === null) throw new ConvexError("مفيش مستخدم بالرقم ده");
    await ctx.db.patch(user._id, { role: "admin" });
    return user._id;
  },
});
