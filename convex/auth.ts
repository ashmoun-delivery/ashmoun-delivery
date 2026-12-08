import Google from "@auth/core/providers/google";
import { Email } from "@convex-dev/auth/providers/Email";
import { Password } from "@convex-dev/auth/providers/Password";
import { convexAuth } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import { normalizePhone } from "./lib/phone";
import { absoluteRedirect } from "./lib/redirects";
import { sendSms } from "./lib/sms";

// The reset code is bound to the phone that requested it: the account ID is the phone.
const ResetCode = Email({
  id: "password-reset",
  maxAge: 15 * 60,
  async generateVerificationToken() {
    const [n] = crypto.getRandomValues(new Uint32Array(1));
    return String(n % 1_000_000).padStart(6, "0");
  },
  // The reset provider is email-shaped, and this app stores the phone as the
  // account's `email`, so the client sends `email: phone` alongside `phone`.
  // Accept both only when they point at the requesting account: Convex Auth
  // rate-limits code attempts by `params.email ?? params.phone`, so rejecting
  // any other value keeps the limit keyed on the account's phone.
  async authorize(params, account) {
    for (const value of [params.email, params.phone]) {
      if (value !== undefined && value !== account.providerAccountId) {
        throw new Error("Reset code does not match this phone");
      }
    }
  },
  async sendVerificationRequest({ identifier, token }) {
    await sendSms(identifier, `Orderatna code: ${token}. Valid for 15 minutes.`);
  },
});

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [
    Password({
      id: "password",
      reset: ResetCode,
      profile(params) {
        const phone = normalizePhone(String(params.phone ?? ""));
        if (!phone) throw new ConvexError("رقم الجوال غير صحيح");
        const name = String(params.name ?? "").trim();
        if (params.flow === "signUp" && name.length < 2) {
          throw new ConvexError("اكتب اسمك");
        }
        return { email: phone, phone, name };
      },
      validatePasswordRequirements(password) {
        if (password.length < 8) {
          throw new ConvexError("يجب أن تتكوّن كلمة المرور من 8 أحرف أو أرقام على الأقل");
        }
      },
    }),
    Google({
      // Convex Auth reads AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET from env by default.
      // Keep email verification from Google; never auto-link by email.
      allowDangerousEmailAccountLinking: false,
      profile(profile) {
        return {
          id: profile.sub,
          name: profile.name,
          email: profile.email,
          image: profile.picture,
          emailVerified: profile.email_verified,
          // Stored on the user doc for audit/debug; authAccounts.providerAccountId is the
          // canonical stable Google identifier (sub).
          googleSub: profile.sub,
        };
      },
    }),
  ],
  callbacks: {
    async redirect({ redirectTo }) {
      // Always absolute: the OAuth callback appends `?code=` to this value.
      return absoluteRedirect(redirectTo);
    },
    async createOrUpdateUser(ctx, args) {
      // Existing linked account (same provider account) => reuse the linked user.
      if (args.existingUserId) {
        const existing = await ctx.db.get(args.existingUserId);
        if (existing) {
          // For Google sign-ins, refresh profile fields only when they are missing or
          // when the update comes from the same verified Google identity. Never touch
          // phone/password-auth fields.
          if (args.provider.id === "google" && args.type === "oauth") {
            const patch: Record<string, unknown> = {};
            const profile = args.profile as {
              name?: unknown;
              email?: unknown;
              image?: unknown;
              emailVerified?: unknown;
              googleSub?: unknown;
            };
            if (typeof profile.name === "string" && profile.name && existing.name !== profile.name) {
              // Keep an existing custom name if present; only fill when missing.
              if (!existing.name) patch.name = profile.name;
            }
            if (typeof profile.email === "string" && profile.email && !existing.email) {
              patch.email = profile.email;
            }
            if (typeof profile.image === "string" && profile.image && existing.image !== profile.image) {
              // Keep image reasonably fresh for Google-sourced profiles.
              patch.image = profile.image;
            }
            if (profile.emailVerified === true && existing.emailVerificationTime === undefined) {
              patch.emailVerificationTime = Date.now();
            }
            if (typeof profile.googleSub === "string" && profile.googleSub && existing.googleSub !== profile.googleSub) {
              patch.googleSub = profile.googleSub;
            }
            if (Object.keys(patch).length > 0) {
              await ctx.db.patch(args.existingUserId, patch);
            }
          }
        }
        return args.existingUserId;
      }

      if (args.provider.id === "google" && args.type === "oauth") {
        // Never auto-merge by email. A Google sign-in with no existing linked account
        // creates a new user. Linking an existing password account to Google must be an
        // explicit, ownership-proven flow (see googleLinkTickets / HTTP link routes).
        const profile = args.profile as {
          name?: unknown;
          email?: unknown;
          image?: unknown;
          emailVerified?: unknown;
          googleSub?: unknown;
        };
        const email = typeof profile.email === "string" ? profile.email : undefined;
        const name =
          typeof profile.name === "string" && profile.name.trim().length > 0
            ? profile.name.trim()
            : email ?? "مستخدم Google";
        return await ctx.db.insert("users", {
          name,
          ...(email ? { email } : {}),
          ...(typeof profile.image === "string" && profile.image ? { image: profile.image } : {}),
          ...(profile.emailVerified === true ? { emailVerificationTime: Date.now() } : {}),
          ...(typeof profile.googleSub === "string" && profile.googleSub
            ? { googleSub: profile.googleSub }
            : {}),
          role: "customer",
        });
      }

      // Password (credentials) sign-up: preserve existing behavior.
      return await ctx.db.insert("users", {
        name: args.profile.name as string | undefined,
        phone: args.profile.phone as string | undefined,
        role: "customer",
      });
    },
  },
});
