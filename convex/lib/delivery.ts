import type { QueryCtx } from "../_generated/server";

export const MAX_DELIVERY_FEE = 200;
export const MAX_DELIVERY_MINUTES = 120;
const DEFAULT_DELIVERY_MINUTES = 20;

const NOT_SET_UP = { fee: 0, extraShopFee: 0, paused: true, minutes: DEFAULT_DELIVERY_MINUTES };

export async function readDelivery(ctx: QueryCtx) {
  const settings = await ctx.db.query("deliverySettings").first();
  return settings
    ? {
        fee: settings.fee,
        extraShopFee: settings.extraShopFee ?? 0,
        paused: settings.paused,
        minutes: settings.minutes ?? DEFAULT_DELIVERY_MINUTES,
      }
    : NOT_SET_UP;
}

export function extraShopsCharge(extraShopFee: number, shopCount: number) {
  return extraShopFee * Math.max(0, shopCount - 1);
}

export function etaMinutes(shops: { prepMinutes: number }[], deliveryMinutes: number) {
  return Math.max(0, ...shops.map((s) => s.prepMinutes)) + deliveryMinutes;
}
