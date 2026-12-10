import type { QueryCtx } from "../_generated/server";

export const MAX_DELIVERY_FEE = 200;

const NOT_SET_UP = { fee: 0, paused: true };

export async function readDelivery(ctx: QueryCtx) {
  const settings = await ctx.db.query("deliverySettings").first();
  return settings ? { fee: settings.fee, paused: settings.paused } : NOT_SET_UP;
}
