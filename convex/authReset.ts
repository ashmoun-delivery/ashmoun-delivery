import { action, internalMutation, internalQuery, mutation } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { v, ConvexError } from "convex/values";
import { normalizePhone } from "./lib/phone";
import { randomHex } from "./lib/oauthCrypto";
import { sendWhatsApp } from "./lib/whatsapp";
import { hash } from "bcryptjs";

const OTP_TTL_MS = 10 * 60 * 1000; // 10 دقائق
const MAX_ATTEMPTS = 5;
const PASSWORD_MIN_LENGTH = 8;

function generateOtp(): string {
  const [n] = crypto.getRandomValues(new Uint32Array(1));
  return String(n % 1_000_000).padStart(6, "0");
}

// استعلام داخلي للبحث عن مستخدم برقم الهاتف (يستخدم عند طلب إعادة التعيين دون تسجيل دخول).
export const getUserByPhone = internalQuery({
  args: { phone: v.string() },
  handler: async (ctx, { phone }) => {
    return ctx.db.query("users").withIndex("phone", (q) => q.eq("phone", phone)).first();
  },
});

// تعديل داخلي لتخزين صف الرمزroscop بشكل ذري (إبطال الرموز السابقة لنفس الرقم).
export const saveOtpRow = internalMutation({
  args: { phone: v.string(), otp: v.string(), resetToken: v.string(), expiresAt: v.number() },
  handler: async (ctx, { phone, otp, resetToken, expiresAt }) => {
    const previous = await ctx.db
      .query("passwordResetOtps")
      .withIndex("by_phone", (q) => q.eq("phone", phone))
      .collect();
    for (const row of previous) await ctx.db.delete(row._id);
    await ctx.db.insert("passwordResetOtps", {
      phone,
      otpCode: otp,
      resetToken,
      expiresAt,
      attempts: 0,
      used: false,
      verified: false,
    });
  },
});

// إجراء إرسال الرمز عبر الواتساب (غير محدّد، يستدعي API خارجي).
export const sendWhatsAppOtp = action({
  args: { phone: v.string(), otp: v.string() },
  handler: async (_ctx, { phone, otp }) => {
    const message =
      `رمز إعادة تعيين كلمة المرور الخاص بك في أوردراتنا هو: ${otp}. ` +
      `الرمز صالح لمدة 10 دقائق فقط.`;
    await sendWhatsApp(phone, message);
  },
});

// --- الخطوة 1: طلب الرمز عبر رقم الهاتف (إجراء) ---
export const requestOtp = action({
  args: { phone: v.string() },
  handler: async (ctx, { phone }) => {
    const normalized = normalizePhone(phone);
    if (!normalized) throw new ConvexError("رقم الجوال غير صحيح");

    const user = await ctx.runQuery(internal.authReset.getUserByPhone, { phone: normalized });
    if (!user) throw new ConvexError("لا يوجد حساب مرتبط بهذا الرقم");

    const otp = generateOtp();
    const now = Date.now();
    const resetToken = randomHex(32);

    await ctx.runMutation(internal.authReset.saveOtpRow, {
      phone: normalized,
      otp,
      resetToken,
      expiresAt: now + OTP_TTL_MS,
    });

    await ctx.runAction(api.authReset.sendWhatsAppOtp, { phone: normalized, otp });

    return { ok: true };
  },
});

// --- الخطوة 2: التحقّق من الرمز وإرجاع رمز إعادة تعيين مؤقت ---
export const verifyOtp = mutation({
  args: { phone: v.string(), otp: v.string() },
  handler: async (ctx, { phone, otp }) => {
    const normalized = normalizePhone(phone);
    if (!normalized) throw new ConvexError("رقم الجوال غير صحيح");

    const now = Date.now();
    const rows = await ctx.db
      .query("passwordResetOtps")
      .withIndex("by_phone", (q) => q.eq("phone", normalized))
      .collect();

    const candidates = rows.filter((r) => !r.used && !r.verified && r.expiresAt > now);
    if (candidates.length === 0) {
      throw new ConvexError("لا يوجد رمز تحقّق صالح لهذا الرقم، اطلب رمزًا جديدًا");
    }

    const row = candidates.reduce((a, b) => (a.expiresAt > b.expiresAt ? a : b));

    if (row.attempts >= MAX_ATTEMPTS) {
      throw new ConvexError("تجاوز عدد المحاولات المسموح بها، اطلب رمزًا جديدًا");
    }

    if (row.otpCode !== otp) {
      await ctx.db.patch(row._id, { attempts: row.attempts + 1 });
      throw new ConvexError("الرمز غير صحيح");
    }

    await ctx.db.patch(row._id, { verified: true, attempts: 0 });
    return { resetToken: row.resetToken };
  },
});

// --- الخطوة 3: تعيين كلمة المرور الجديدة وإبطال الرمز ---
export const resetPassword = mutation({
  args: { resetToken: v.string(), newPassword: v.string() },
  handler: async (ctx, { resetToken, newPassword }) => {
    if (newPassword.length < PASSWORD_MIN_LENGTH) {
      throw new ConvexError("يجب أن تكون كلمة المرور 8 أحرف أو أرقام على الأقل");
    }

    const row = await ctx.db
      .query("passwordResetOtps")
      .withIndex("by_resetToken", (q) => q.eq("resetToken", resetToken))
      .first();
    if (!row) throw new ConvexError("رمز إعادة التعيين غير صالح");
    if (row.used) throw new ConvexError("هذا الرمز استُخدم بالفعل");
    if (!row.verified) throw new ConvexError("يُرجى التحقّق من رمز التحقّق أولًا");
    const now = Date.now();
    if (row.expiresAt < now) throw new ConvexError("انتهت صلاحية رمز إعادة التعيين");

    const user = await ctx.db.query("users").withIndex("phone", (q) => q.eq("phone", row.phone)).first();
    if (!user) throw new ConvexError("المستخدم غير موجود");

    const passwordHash = await hash(newPassword, 12);

    await ctx.db.patch(user._id, { passwordHash });
    await ctx.db.patch(row._id, { used: true });

    return { ok: true };
  },
});
