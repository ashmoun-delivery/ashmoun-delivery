import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v, type ObjectType } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { requireUser } from "./lib/session";
import { geoPoint } from "./schema";

const MAX_ADDRESSES = 20;
const MAX_STREET = 300;
const MAX_LANDMARK = 150;

const fields = {
  label: v.string(),
  street: v.string(),
  landmark: v.string(),
  location: v.optional(geoPoint),
};

function clean({ label, street, landmark, location }: ObjectType<typeof fields>) {
  const description = street.trim();
  if (description.length < 3) throw new ConvexError("اكتب وصف العنوان");
  if (description.length > MAX_STREET) throw new ConvexError("وصف العنوان طويل، اختصره شوية");
  if (landmark.trim().length > MAX_LANDMARK) throw new ConvexError("العلامة المميزة طويلة، اختصرها شوية");
  return { label: label.trim().slice(0, 30) || "البيت", street: description, landmark: landmark.trim(), location };
}

async function ownAddress(ctx: QueryCtx, addressId: Id<"addresses">) {
  const user = await requireUser(ctx);
  const address = await ctx.db.get(addressId);
  if (address === null || address.userId !== user._id) throw new ConvexError("العنوان غير موجود");
  return address;
}

async function makeRoom(ctx: QueryCtx, userId: Id<"users">) {
  const count = (await ctx.db.query("addresses").withIndex("by_user", (q) => q.eq("userId", userId)).collect()).length;
  if (count >= MAX_ADDRESSES) throw new ConvexError("عندك عناوين كتير، امسح واحد الأول");
}

/** The signed-in customer's addresses, most recently picked first; the first one is the selected address. */
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return [];
    return await ctx.db
      .query("addresses")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(MAX_ADDRESSES);
  },
});

export const create = mutation({
  args: fields,
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    await makeRoom(ctx, user._id);
    return await ctx.db.insert("addresses", { userId: user._id, ...clean(args), lastUsedAt: Date.now() });
  },
});

export const update = mutation({
  args: { addressId: v.id("addresses"), ...fields },
  handler: async (ctx, { addressId, ...args }) => {
    const address = await ownAddress(ctx, addressId);
    const { location, ...rest } = clean(args);
    // In a Convex patch an undefined value deletes the field, so keep a saved location unless a new one came.
    await ctx.db.patch(address._id, location === undefined ? rest : { ...rest, location });
  },
});

export const select = mutation({
  args: { addressId: v.id("addresses") },
  handler: async (ctx, { addressId }) => {
    const address = await ownAddress(ctx, addressId);
    await ctx.db.patch(address._id, { lastUsedAt: Date.now() });
  },
});

export const remove = mutation({
  args: { addressId: v.id("addresses") },
  handler: async (ctx, { addressId }) => {
    const address = await ownAddress(ctx, addressId);
    await ctx.db.delete(address._id);
  },
});

/** Undoes a delete: the address comes back with its old last-used time, so the selection returns too. */
export const restore = mutation({
  args: { ...fields, lastUsedAt: v.number() },
  handler: async (ctx, { lastUsedAt, ...args }) => {
    const user = await requireUser(ctx);
    await makeRoom(ctx, user._id);
    return await ctx.db.insert("addresses", {
      userId: user._id,
      ...clean(args),
      lastUsedAt: Math.min(lastUsedAt, Date.now()),
    });
  },
});
