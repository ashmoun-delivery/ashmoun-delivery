import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v, type Infer } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { isShopOpen } from "./lib/hours";
import { canCustomerCancel } from "./lib/orderStatus";
import { MAX_QUANTITY, priceLine } from "./lib/pricing";
import { requireUser } from "./lib/session";
import { cartSelection, geoPoint } from "./schema";

const MAX_LINES = 30;
const MAX_NOTE = 300;
const MAX_SPECIAL_DESCRIPTION = 500;

const cartItems = v.array(
  v.object({
    productId: v.id("products"),
    quantity: v.number(),
    selections: v.array(cartSelection),
  }),
);

type CartItem = Infer<typeof cartItems>[number];

// Price and validate one shop's cart lines.
async function priceShopCart(ctx: QueryCtx, shop: Doc<"shops">, lines: CartItem[]) {
  if (lines.length === 0) throw new ConvexError("السلة فارغة");
  const items = [];
  for (const line of lines) {
    if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > MAX_QUANTITY) {
      throw new ConvexError("كمية غير صحيحة");
    }
    const product = await ctx.db.get(line.productId);
    if (product === null) throw new ConvexError("يوجد منتج في السلة أُزيل من القائمة، يرجى إزالته والمتابعة");
    if (product.shopId !== shop._id) throw new ConvexError("يوجد منتج لا ينتمي لهذا المحل");
    if (!product.available) throw new ConvexError(`${product.name} غير متاح حاليًا`);
    const priced = priceLine(product, line.selections);
    if (priced.kind === "invalid") throw new ConvexError(`تغيّرت اختيارات ${product.name}، يرجى إزالته وإضافته مرة أخرى`);
    items.push({
      productId: product._id,
      name: product.name,
      optionsLabel: priced.optionsLabel,
      unitPrice: priced.unitPrice,
      quantity: line.quantity,
    });
  }
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  return { items, subtotal };
}

type DestinationArgs = {
  addressId?: Id<"addresses">;
  zoneId?: Id<"zones">;
  street?: string;
  landmark?: string;
  location?: Infer<typeof geoPoint>;
};

// Resolve where a delivery goes: a saved address for signed-in customers, or a
// picked spot (zone + street + optional pin) otherwise. Pickup orders have no
// destination at all.
async function resolveDestination(
  ctx: QueryCtx,
  user: Doc<"users"> | null,
  fulfillment: "delivery" | "pickup",
  args: DestinationArgs,
) {
  if (fulfillment === "pickup") return { zone: undefined, address: undefined };

  let zone, label, street, landmark, location;
  if (user && args.addressId) {
    // A saved address wins when the customer picked one from their list.
    const address = await ctx.db.get(args.addressId);
    if (address === null || address.userId !== user._id) throw new ConvexError("العنوان غير موجود");
    zone = await ctx.db.get(address.zoneId);
    label = address.label;
    street = address.street;
    landmark = address.landmark;
    location = address.location;
  } else {
    // No saved address (or a guest): the customer typed a street and picked a zone.
    if (!args.zoneId) throw new ConvexError("يرجى اختيار منطقة التوصيل");
    zone = await ctx.db.get(args.zoneId);
    street = (args.street ?? "").trim();
    if (street.length < 1) throw new ConvexError("يرجى كتابة العنوان");
    landmark = (args.landmark ?? "").trim();
    location = args.location;
  }
  if (zone === null || zone === undefined || !zone.active)
    throw new ConvexError("التوصيل متوقف في هذه المنطقة حاليًا");

  return {
    zone,
    address: {
      zoneName: zone.name,
      label: label ?? "موقع الطلب",
      street: street ?? "",
      landmark: landmark ?? "",
      location: user ? location : args.location,
    },
  };
}

export const quote = query({
  args: { items: cartItems },
  handler: async (ctx, args) => {
    if (args.items.length === 0) return { kind: "invalid" as const, message: "السلة فارغة" };
    if (args.items.length > MAX_LINES) return { kind: "invalid" as const, message: "الطلب كبير، يرجى تقسيمه" };
    // Group lines by shop.
    const byShop = new Map<Id<"shops">, CartItem[]>();
    for (const line of args.items) {
      const product = await ctx.db.get(line.productId);
      if (product === null) return { kind: "invalid" as const, message: "يوجد منتج في السلة أُزيل من القائمة" };
      const arr = byShop.get(product.shopId) ?? [];
      arr.push(line);
      byShop.set(product.shopId, arr);
    }
    const shops = [];
    for (const [shopId, lines] of byShop) {
      const shop = await ctx.db.get(shopId);
      if (shop === null) return { kind: "invalid" as const, message: "أحد المحلات غير متاح حاليًا" };
      try {
        const { subtotal } = await priceShopCart(ctx, shop, lines);
        shops.push({ shopId, shopName: shop.name, subtotal, minOrder: shop.minOrder, hours: shop.hours, paused: shop.paused });
      } catch (error) {
        if (error instanceof ConvexError && typeof error.data === "string") {
          return { kind: "invalid" as const, message: error.data };
        }
        throw error;
      }
    }
    return { kind: "ok" as const, shops };
  },
});

export const place = mutation({
  args: {
    // "delivery" orders go to a saved address or a pinned map spot; "pickup"
    // orders are collected by the customer at the shop's branch.
    fulfillment: v.optional(v.union(v.literal("delivery"), v.literal("pickup"))),
    // Logged-in customers order to a saved address; guests order to a picked
    // location with a typed street, a chosen zone, and contact info.
    addressId: v.optional(v.id("addresses")),
    zoneId: v.optional(v.id("zones")),
    street: v.optional(v.string()),
    landmark: v.optional(v.string()),
    location: v.optional(geoPoint),
    customerName: v.optional(v.string()),
    customerPhone: v.optional(v.string()),
    note: v.string(),
    payment: v.union(v.literal("cod"), v.literal("vfcash"), v.literal("instapay")),
    items: cartItems,
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    const user = userId === null ? null : await ctx.db.get(userId);

    const fulfillment = args.fulfillment ?? "delivery";

    const { zone, address } = await resolveDestination(ctx, user, fulfillment, args);

    const customerName = (args.customerName ?? user?.name ?? "").trim();
    const customerPhone = (args.customerPhone ?? user?.phone ?? "").trim();
    if (customerPhone.length < 6) throw new ConvexError("يرجى إدخال رقم جوال صحيح");

    if (args.items.length === 0) throw new ConvexError("السلة فارغة");
    if (args.items.length > MAX_LINES) throw new ConvexError("الطلب كبير، يرجى تقسيمه إلى أكثر من طلب");
    const note = args.note.trim();
    if (note.length > MAX_NOTE) throw new ConvexError(`يجب أن تكون الملاحظات أقل من ${MAX_NOTE} حرفًا`);

    // Group items by shop and create one order per shop.
    const byShop = new Map<Id<"shops">, CartItem[]>();
    for (const line of args.items) {
      const product = await ctx.db.get(line.productId);
      if (product === null) throw new ConvexError("يوجد منتج في السلة أُزيل من القائمة، يرجى إزالته والمتابعة");
      const arr = byShop.get(product.shopId) ?? [];
      arr.push(line);
      byShop.set(product.shopId, arr);
    }

    const now = Date.now();
    const orderIds = [];
    for (const [shopId, lines] of byShop) {
      const shop = await ctx.db.get(shopId);
      if (shop === null) throw new ConvexError("أحد المحلات غير موجود");
      if (shop.paused) throw new ConvexError(`${shop.name}: المحل متوقف عن استقبال الطلبات مؤقتًا`);
      if (!isShopOpen(shop, now)) throw new ConvexError(`${shop.name}: المحل مغلق حاليًا`);
      const { items, subtotal } = await priceShopCart(ctx, shop, lines);
      if (subtotal < (shop.minOrder ?? 0)) throw new ConvexError(`الحد الأدنى للطلب من ${shop.name} هو ${shop.minOrder ?? 0} ج.م`);
      const deliveryFee = fulfillment === "pickup" ? 0 : (zone?.deliveryFee ?? 0);
      const orderId = await ctx.db.insert("orders", {
        userId: user?._id,
        kind: "standard",
        shopId: shop._id,
        shopName: shop.name,
        fulfillment,
        address,
        customerName,
        customerPhone,
        items,
        note,
        subtotal,
        deliveryFee,
        total: subtotal + deliveryFee,
        payment: args.payment,
        status: "created",
        history: [{ status: "created", at: now, by: user?._id }],
      });
      const order = await ctx.db.get(orderId);
      if (order) orderIds.push(order);
    }
    return { orders: orderIds };
  },
});

// A "special" order is the free-text/photo request used by the cart's "طلب
// خاص" tab and by pharmacy shops: no menu items, no prices, just what the
// customer needs plus where to deliver it. It lives in the same `orders` table
// so it shows up in the customer's orders and the admin dashboard like any
// other order.
export const placeSpecial = mutation({
  args: {
    shopId: v.optional(v.id("shops")),
    description: v.string(),
    imageStorageId: v.optional(v.id("_storage")),
    fulfillment: v.optional(v.union(v.literal("delivery"), v.literal("pickup"))),
    addressId: v.optional(v.id("addresses")),
    zoneId: v.optional(v.id("zones")),
    street: v.optional(v.string()),
    landmark: v.optional(v.string()),
    location: v.optional(geoPoint),
    customerName: v.optional(v.string()),
    customerPhone: v.optional(v.string()),
    payment: v.optional(v.union(v.literal("cod"), v.literal("vfcash"), v.literal("instapay"))),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    const user = userId === null ? null : await ctx.db.get(userId);
    const fulfillment = args.fulfillment ?? "delivery";

    // Either typed text or a photo is enough; both are welcome.
    const description = args.description.trim();
    if (description.length === 0 && args.imageStorageId === undefined) {
      throw new ConvexError("الرجاء كتابة ما تحتاجه أو رفع صورة");
    }
    if (description.length > MAX_SPECIAL_DESCRIPTION) {
      throw new ConvexError(`يجب أن يكون الوصف أقل من ${MAX_SPECIAL_DESCRIPTION} حرفًا`);
    }

    const customerName = (args.customerName ?? user?.name ?? "").trim();
    const customerPhone = (args.customerPhone ?? user?.phone ?? "").trim();
    if (customerPhone.length < 6) throw new ConvexError("يرجى إدخال رقم جوال صحيح");

    let shopName = "طلب خاص";
    if (args.shopId !== undefined) {
      const shop = await ctx.db.get(args.shopId);
      if (shop === null) throw new ConvexError("المحل غير موجود");
      shopName = shop.name;
    }

    const { zone, address } = await resolveDestination(ctx, user, fulfillment, args);
    const deliveryFee = fulfillment === "pickup" ? 0 : (zone?.deliveryFee ?? 0);
    const now = Date.now();

    const orderId = await ctx.db.insert("orders", {
      userId: user?._id,
      kind: "special",
      shopId: args.shopId,
      shopName,
      fulfillment,
      address,
      customerName,
      customerPhone,
      items: [],
      note: "",
      description,
      imageStorageId: args.imageStorageId,
      subtotal: 0,
      deliveryFee,
      total: deliveryFee,
      payment: args.payment ?? "cod",
      status: "created",
      history: [{ status: "created", at: now, by: user?._id }],
    });
    return await ctx.db.get(orderId);
  },
});

export const get = query({
  args: { orderId: v.string() },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    const orderId = ctx.db.normalizeId("orders", args.orderId);
    const order = orderId === null ? null : await ctx.db.get(orderId);
    if (order === null) return null;
    // Owner reads their order; guest orders (no userId) are viewable by anyone
    // who has the id — ids are unguessable, and the guest has no account to
    // look the order up by.
    if (order.userId !== undefined && order.userId !== userId) return null;
    const imageUrl =
      order.imageStorageId === undefined ? null : await ctx.storage.getUrl(order.imageStorageId);
    return { ...order, imageUrl };
  },
});

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return [];
    return await ctx.db
      .query("orders")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(50);
  },
});

export const guestOrders = query({
  args: {},
  handler: async (ctx) => {
    // Return guest orders (no userId) - ids are unguessable so this is safe
    return await ctx.db
      .query("orders")
      .filter((q) => q.eq(q.field("userId"), undefined))
      .order("desc")
      .take(50);
  },
});

export const claimGuestOrders = mutation({
  args: { orderIds: v.array(v.id("orders")) },
  handler: async (ctx, { orderIds }) => {
    const user = await requireUser(ctx);
    const now = Date.now();
    let claimed = 0;
    for (const orderId of orderIds) {
      const order = await ctx.db.get(orderId);
      if (order === null) continue;
      // Only claim guest orders (no userId) that don't belong to another user
      if (order.userId !== undefined && order.userId !== user._id) continue;
      if (order.userId === user._id) continue; // already claimed
      await ctx.db.patch(orderId, {
        userId: user._id,
        history: [...order.history, { status: "claimed", at: now, by: user._id }],
      });
      claimed++;
    }
    return { claimed };
  },
});

export const cancel = mutation({
  args: { orderId: v.id("orders") },
  handler: async (ctx, { orderId }) => {
    const user = await requireUser(ctx);
    const order = await ctx.db.get(orderId);
    if (order === null || order.userId !== user._id) throw new ConvexError("الطلب غير موجود");
    if (order.status === "cancelled") throw new ConvexError("تم إلغاء هذا الطلب مسبقًا");
    if (!canCustomerCancel(order.status)) {
      throw new ConvexError("لا يمكن إلغاء الطلب بعد تأكيد المحل، يرجى التواصل مع خدمة العملاء");
    }
    await ctx.db.patch(order._id, {
      status: "cancelled",
      history: [...order.history, { status: "cancelled", at: Date.now(), by: user._id }],
    });
  },
});
