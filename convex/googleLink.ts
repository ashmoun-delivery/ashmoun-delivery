import { ConvexError, v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import { sha256Base64Url } from "./lib/oauthCrypto";

// Helpers for the explicit Google-account linking flow.
//
// The flow exists because Convex Auth v0.0.96 can't attach a new OAuth account to
// the currently signed-in user: `createOrUpdateUser` only receives an
// `existingUserId` (from an already-linked account), never the active session.
// Linking therefore uses a single-use ticket created by an authenticated mutation,
// an OAuth redirect handled by `http.ts`, and a server-side ID-token check before
// any `authAccounts` row is written.

export const getTicketByToken = internalQuery({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const tokenHash = await sha256Base64Url(token);
    const ticket = await ctx.db
      .query("googleLinkTickets")
      .withIndex("by_tokenHash", (q) => q.eq("tokenHash", tokenHash))
      .unique();
    if (ticket === null) return null;
    if (ticket.usedAt !== undefined || ticket.expiresAt < Date.now()) return null;
    return ticket;
  },
});

export const consumeTicket = internalMutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const tokenHash = await sha256Base64Url(token);
    const ticket = await ctx.db
      .query("googleLinkTickets")
      .withIndex("by_tokenHash", (q) => q.eq("tokenHash", tokenHash))
      .unique();
    if (ticket === null) return null;
    if (ticket.usedAt !== undefined) return null;
    if (ticket.expiresAt < Date.now()) {
      await ctx.db.delete(ticket._id);
      return null;
    }
    // Consume before exchanging the code so a replay can't race the callback.
    await ctx.db.patch(ticket._id, { usedAt: Date.now() });
    return ticket;
  },
});

export const linkAccount = internalMutation({
  args: {
    userId: v.id("users"),
    sub: v.string(),
    email: v.string(),
    emailVerified: v.boolean(),
    name: v.optional(v.string()),
    image: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (user === null) {
      throw new ConvexError("الحساب غير موجود");
    }

    const existing = await ctx.db
      .query("authAccounts")
      .withIndex("providerAndAccountId", (q) =>
        q.eq("provider", "google").eq("providerAccountId", args.sub),
      )
      .unique();

    if (existing !== null) {
      if (existing.userId !== args.userId) {
        // Never steal an account that is already linked to someone else.
        return { ok: false as const, reason: "already_linked" as const };
      }
      if (args.emailVerified && existing.emailVerified !== args.email) {
        await ctx.db.patch(existing._id, { emailVerified: args.email });
      }
      return { ok: true as const };
    }

    await ctx.db.insert("authAccounts", {
      userId: args.userId,
      provider: "google",
      providerAccountId: args.sub,
      ...(args.emailVerified ? { emailVerified: args.email } : {}),
    });

    // Fill missing profile fields only; never overwrite user-entered data.
    const patch: {
      email?: string;
      image?: string;
      name?: string;
      emailVerificationTime?: number;
      googleSub?: string;
    } = {};
    if (!user.email) patch.email = args.email;
    if (!user.image && args.image) patch.image = args.image;
    if (!user.name && args.name) patch.name = args.name;
    if (args.emailVerified && user.emailVerificationTime === undefined) {
      patch.emailVerificationTime = Date.now();
    }
    if (user.googleSub !== args.sub) patch.googleSub = args.sub;
    if (Object.keys(patch).length > 0) await ctx.db.patch(args.userId, patch);

    return { ok: true as const };
  },
});

export const deleteExpired = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const tickets = await ctx.db.query("googleLinkTickets").collect();
    for (const ticket of tickets) {
      if (ticket.expiresAt < now) await ctx.db.delete(ticket._id);
    }
  },
});
