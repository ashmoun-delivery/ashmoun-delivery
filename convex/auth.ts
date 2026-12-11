import { Phone } from "@convex-dev/auth/providers/Phone";
import { convexAuth } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import type { MutationCtx } from "./_generated/server";
import { normalizePhone } from "./lib/phone";
import { canSendSms, sendSms } from "./lib/sms";

const RESEND_AFTER_MS = 60_000;
const MAX_SENDS_PER_HOUR = 5;
const HOUR_MS = 60 * 60_000;

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [
    Phone({
      id: "phone",
      maxAge: 10 * 60,
      async generateVerificationToken() {
        const [n] = crypto.getRandomValues(new Uint32Array(1));
        return String(n % 1_000_000).padStart(6, "0");
      },
      // A sign-in call without a provider verifies the code without the patched email check,
      // and Convex Auth keys its wrong-code limit on `params.email ?? params.phone`.
      async authorize(params, account) {
        if (params.email !== undefined || params.phone !== account.providerAccountId) {
          throw new Error("Code does not match this phone");
        }
      },
      async sendVerificationRequest({ identifier, token }) {
        await sendSms(identifier, `كود الدخول: ${token}`);
      },
    }),
  ],
  callbacks: {
    // Runs inside the mutation that stores a new code, before the old code is replaced, so a
    // refused send leaves the code the customer already has working.
    async createOrUpdateUser(ctx: MutationCtx, { existingUserId, type, profile }) {
      if (type === "phone") {
        if (!canSendSms()) throw new ConvexError("الدخول بالكود مش متاح دلوقتي، جرب تاني بعدين");
        await recordSend(ctx, profile.phone);
      }
      if (existingUserId) return existingUserId;
      const phone = normalizePhone(String(profile.phone ?? ""));
      if (phone === null) throw new ConvexError("رقم الموبايل غير صحيح");
      const existing = await ctx.db
        .query("users")
        .withIndex("phone", (q) => q.eq("phone", phone))
        .first();
      if (existing) return existing._id;
      return await ctx.db.insert("users", { phone, role: "customer" });
    },
  },
});

async function recordSend(ctx: MutationCtx, phoneParam: unknown) {
  const phone = typeof phoneParam === "string" ? normalizePhone(phoneParam) : null;
  if (phone === null || phone !== phoneParam) throw new ConvexError("رقم الموبايل غير صحيح");
  const now = Date.now();
  const row = await ctx.db
    .query("authCodeSends")
    .withIndex("by_phone", (q) => q.eq("phone", phone))
    .unique();
  const recent = (row?.sentAt ?? []).filter((at) => at > now - HOUR_MS);
  const last = recent.at(-1);
  if (last !== undefined && now - last < RESEND_AFTER_MS) {
    throw new ConvexError(`استنى ${Math.ceil((RESEND_AFTER_MS - (now - last)) / 1000)} ثانية وابعت تاني`);
  }
  if (recent.length >= MAX_SENDS_PER_HOUR) throw new ConvexError("طلبت أكواد كتير، جرب تاني بعد ساعة");
  const sentAt = [...recent, now];
  if (row) await ctx.db.patch(row._id, { sentAt });
  else await ctx.db.insert("authCodeSends", { phone, sentAt });
}
