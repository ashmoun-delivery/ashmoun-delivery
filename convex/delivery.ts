import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { MAX_DELIVERY_FEE, readDelivery } from "./lib/delivery";
import { requireAdmin } from "./lib/session";

export const get = query({
  args: {},
  handler: (ctx) => readDelivery(ctx),
});

export const update = mutation({
  args: { fee: v.optional(v.number()), paused: v.optional(v.boolean()) },
  handler: async (ctx, { fee, paused }) => {
    await requireAdmin(ctx);
    if (fee !== undefined && (!Number.isFinite(fee) || fee < 0 || fee > MAX_DELIVERY_FEE)) {
      throw new ConvexError(`رسوم التوصيل لازم تكون بين 0 و ${MAX_DELIVERY_FEE} ج.م`);
    }
    const current = await readDelivery(ctx);
    const next = { fee: fee ?? current.fee, paused: paused ?? current.paused };
    const settings = await ctx.db.query("deliverySettings").first();
    if (settings === null) await ctx.db.insert("deliverySettings", next);
    else await ctx.db.patch(settings._id, next);
  },
});
