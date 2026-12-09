import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { pkceChallenge, randomHex, sha256Base64Url } from "./lib/oauthCrypto";
import { absoluteRedirect, isAllowedRedirect } from "./lib/redirects";
import { requireUser } from "./lib/session";

export const me = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    const user = userId === null ? null : await ctx.db.get(userId);
    if (user === null) return null;
    const address = await ctx.db
      .query("addresses")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .first();

    // Derive auth providers from linked accounts. Do not trust frontend; this is server-read.
    const accounts = await ctx.db
      .query("authAccounts")
      .withIndex("userIdAndProvider", (q) => q.eq("userId", user._id))
      .collect();
    const providerIds = [...new Set(accounts.map((a) => a.provider))];
    const hasPassword = providerIds.includes("password");
    const hasGoogle = providerIds.includes("google");
    const primaryProvider = hasGoogle && !hasPassword ? "google" : hasPassword ? "password" : providerIds[0] ?? null;

    return {
      _id: user._id,
      name: user.name ?? "",
      phone: user.phone ?? "",
      email: user.email ?? "",
      image: user.image ?? "",
      emailVerified: user.emailVerificationTime !== undefined,
      provider: primaryProvider,
      providers: providerIds,
      isAdmin: user.role === "admin",
      hasAddress: address !== null,
    };
  },
});

const pushToken = /^Expo(nent)?PushToken\[.+\]$/;
const MAX_PUSH_TOKENS = 5;

export const savePushToken = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const user = await requireUser(ctx);
    if (!pushToken.test(token)) throw new ConvexError("رمز إشعارات غير صحيح");
    const existing = await ctx.db
      .query("pushTokens")
      .withIndex("by_token", (q) => q.eq("token", token))
      .unique();
    if (existing === null) await ctx.db.insert("pushTokens", { token, userId: user._id });
    else if (existing.userId !== user._id) await ctx.db.patch(existing._id, { userId: user._id });
    const mine = await ctx.db
      .query("pushTokens")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .order("desc")
      .collect();
    for (const stale of mine.slice(MAX_PUSH_TOKENS)) await ctx.db.delete(stale._id);
  },
});

export const removePushToken = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const user = await requireUser(ctx);
    const existing = await ctx.db
      .query("pushTokens")
      .withIndex("by_token", (q) => q.eq("token", token))
      .unique();
    if (existing?.userId === user._id) await ctx.db.delete(existing._id);
  },
});

// ---- Google account linking (explicit, ownership-proven) ----
// The built-in Convex Auth OAuth flow can't link to the currently signed-in user in v0.0.96.
// This ticket proves the caller is authenticated at link-start time; the HTTP callback
// verifies the Google ID token server-side and only then inserts the authAccounts row.

const LINK_TICKET_TTL_MS = 10 * 60 * 1000;

export const createGoogleLinkTicket = mutation({
  args: { redirectTo: v.string() },
  handler: async (ctx, { redirectTo }) => {
    const user = await requireUser(ctx);
    if (!isAllowedRedirect(redirectTo)) {
      throw new ConvexError("وجهة إعادة التوجيه غير مسموح بها");
    }
    const returnTo = absoluteRedirect(redirectTo);

    // If already linked, no-op ticket is unnecessary.
    const existingGoogle = await ctx.db
      .query("authAccounts")
      .withIndex("userIdAndProvider", (q) => q.eq("userId", user._id).eq("provider", "google"))
      .first();
    if (existingGoogle) {
      throw new ConvexError("حساب Google مربوط بهذا الحساب بالفعل");
    }

    // Clean up expired/used tickets for this user (best-effort).
    const old = await ctx.db
      .query("googleLinkTickets")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();
    const now = Date.now();
    for (const row of old) {
      if (row.usedAt !== undefined || row.expiresAt < now) await ctx.db.delete(row._id);
    }

    const token = randomHex(32);
    const codeVerifier = randomHex(48);
    const nonce = randomHex(32);
    await ctx.db.insert("googleLinkTickets", {
      userId: user._id,
      tokenHash: await sha256Base64Url(token),
      codeVerifier,
      codeChallenge: await pkceChallenge(codeVerifier),
      nonce,
      redirectTo: returnTo,
      expiresAt: now + LINK_TICKET_TTL_MS,
    });

    return { token };
  },
});
