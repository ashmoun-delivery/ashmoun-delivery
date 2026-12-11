import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { MAX_DELIVERY_FEE, MAX_DELIVERY_MINUTES, readDelivery } from "./lib/delivery";
import { requireAdmin } from "./lib/session";

function validFee(fee: number) {
  return Number.isFinite(fee) && fee >= 0 && fee <= MAX_DELIVERY_FEE;
}

export const get = query({
  args: {},
  handler: (ctx) => readDelivery(ctx),
});

export const update = mutation({
  args: {
    fee: v.optional(v.number()),
    extraShopFee: v.optional(v.number()),
    paused: v.optional(v.boolean()),
    minutes: v.optional(v.number()),
  },
  handler: async (ctx, { fee, extraShopFee, paused, minutes }) => {
    await requireAdmin(ctx);
    if (fee !== undefined && !validFee(fee)) {
      throw new ConvexError(`رسوم التوصيل لازم تكون بين 0 و ${MAX_DELIVERY_FEE} ج.م`);
    }
    if (extraShopFee !== undefined && !validFee(extraShopFee)) {
      throw new ConvexError(`رسوم المحل الزيادة لازم تكون بين 0 و ${MAX_DELIVERY_FEE} ج.م`);
    }
    if (minutes !== undefined && (!Number.isInteger(minutes) || minutes < 1 || minutes > MAX_DELIVERY_MINUTES)) {
      throw new ConvexError(`وقت التوصيل لازم يكون بين 1 و ${MAX_DELIVERY_MINUTES} دقيقة`);
    }
    const current = await readDelivery(ctx);
    const next = {
      fee: fee ?? current.fee,
      extraShopFee: extraShopFee ?? current.extraShopFee,
      paused: paused ?? current.paused,
      minutes: minutes ?? current.minutes,
    };
    const settings = await ctx.db.query("deliverySettings").first();
    if (settings === null) await ctx.db.insert("deliverySettings", next);
    else await ctx.db.patch(settings._id, next);
  },
});
