import { internalMutation } from "./_generated/server";

// Convex Auth looks sign-in codes up by hash across all accounts with `.unique()`,
// so expired codes left behind would make a new 6-digit code collide.
export const deleteExpired = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const codes = await ctx.db.query("authVerificationCodes").collect();
    for (const code of codes) {
      if (code.expirationTime < now) await ctx.db.delete(code._id);
    }
    const sends = await ctx.db.query("authCodeSends").collect();
    for (const row of sends) {
      if (row.sentAt.every((at) => at < now - 60 * 60_000)) await ctx.db.delete(row._id);
    }
  },
});
