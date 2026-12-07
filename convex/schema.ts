import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { orderStatus } from "./lib/orderStatus";

export const weeklyHours = v.array(
  v.object({
    day: v.number(),
    open: v.number(),
    close: v.number(),
  }),
);

export const optionGroup = v.object({
  key: v.string(),
  name: v.string(),
  min: v.number(),
  max: v.number(),
  options: v.array(
    v.object({ key: v.string(), name: v.string(), priceDelta: v.number() }),
  ),
});

export const cartSelection = v.object({
  groupKey: v.string(),
  optionKeys: v.array(v.string()),
});

export const geoPoint = v.object({ lat: v.number(), lng: v.number() });

export default defineSchema({
  ...authTables,
  users: defineTable({
    name: v.optional(v.string()),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
    image: v.optional(v.string()),
    emailVerificationTime: v.optional(v.number()),
    phoneVerificationTime: v.optional(v.number()),
    isAnonymous: v.optional(v.boolean()),
    role: v.optional(v.union(v.literal("customer"), v.literal("admin"))),
    // Stable Google subject ID (sub). The canonical link is authAccounts.providerAccountId,
    // but we store this for easy debugging/auditing on the user record.
    googleSub: v.optional(v.string()),
    // كلمة المرور المشفرة (bcrypt) تُحدّث عبر تدفق نسيان كلمة المرور المخصّص.
    // تواصل مصادقة Convex الرموز السرية عبر جدول authTransactions المنفصل.
    passwordHash: v.optional(v.string()),
  })
    .index("email", ["email"])
    .index("phone", ["phone"])
    .index("googleSub", ["googleSub"]),

  // رموز التحقق المؤقتة لإعادة تعيين كلمة المرور عبر الواتساب (OTP).
  passwordResetOtps: defineTable({
    phone: v.string(),
    otpCode: v.string(),
    resetToken: v.string(),
    expiresAt: v.number(),
    attempts: v.number(),
    used: v.boolean(),
    verified: v.boolean(),
  })
    .index("by_phone", ["phone"])
    .index("by_resetToken", ["resetToken"])
    .index("by_phone_active", ["phone", "used", "verified"]),

  // One row per device; a token moves to whoever signed in last on that device.
  pushTokens: defineTable({
    token: v.string(),
    userId: v.id("users"),
  })
    .index("by_token", ["token"])
    .index("by_user", ["userId"]),

  // Short-lived, single-use tickets for explicitly linking a Google account to an
  // already-authenticated (signed-in) user. The ticket is created by an authenticated
  // mutation and consumed by the Google link HTTP callback after server-side token
  // verification. This prevents email-based auto-merge and CSRF-style linking.
  googleLinkTickets: defineTable({
    userId: v.id("users"),
    tokenHash: v.string(),
    codeVerifier: v.string(),
    codeChallenge: v.string(),
    nonce: v.string(),
    redirectTo: v.string(),
    expiresAt: v.number(),
    usedAt: v.optional(v.number()),
  })
    .index("by_tokenHash", ["tokenHash"])
    .index("by_user", ["userId"]),

  zones: defineTable({
    name: v.string(),
    kind: v.union(v.literal("city"), v.literal("village")),
    deliveryFee: v.number(),
    active: v.boolean(),
    sortOrder: v.number(),
    polygon: v.optional(v.array(geoPoint)),
  }).index("by_sort", ["sortOrder"]),

  addresses: defineTable({
    userId: v.id("users"),
    zoneId: v.id("zones"),
    label: v.string(),
    street: v.string(),
    landmark: v.string(),
    location: v.optional(geoPoint),
    isDefault: v.boolean(),
  }).index("by_user", ["userId"]),

  categories: defineTable({
    name: v.string(),
    slug: v.optional(v.string()),
    emoji: v.string(),
    tint: v.string(),
    sortOrder: v.number(),
  }).index("by_sort", ["sortOrder"])
    .index("by_slug", ["slug"]),

  // Shop-page categories (the strip shown above a section's shops). They are a
  // separate table from `categories` (the home-page sections) and each one is
  // attached to exactly one home section.
  shopCategories: defineTable({
    name: v.string(),
    slug: v.optional(v.string()),
    emoji: v.string(),
    tint: v.string(),
    sectionId: v.id("categories"),
    sortOrder: v.number(),
  })
    .index("by_section", ["sectionId", "sortOrder"])
    .index("by_slug", ["slug"]),

  // Many-to-many: a shop can appear in more than one shop-page category
  // (e.g. جوهر in both Pizza and Burgers).
  shopCategoryShops: defineTable({
    shopCategoryId: v.id("shopCategories"),
    shopId: v.id("shops"),
  })
    .index("by_category", ["shopCategoryId"])
    .index("by_shop", ["shopId"]),

  shops: defineTable({
    name: v.string(),
    categoryId: v.id("categories"),
    slug: v.optional(v.string()),
    kind: v.optional(v.string()),
    description: v.string(),
    emoji: v.string(),
    tint: v.string(),
    imageUrl: v.optional(v.string()),
    hours: weeklyHours,
    paused: v.boolean(),
    minOrder: v.optional(v.number()),
    prepMinutes: v.optional(v.number()),
    rating: v.optional(v.number()),
    reviewsCount: v.optional(v.number()),
    sortOrder: v.optional(v.number()),
  }).index("by_category", ["categoryId"])
    .index("by_category_sort", ["categoryId", "sortOrder"])
    .index("by_slug", ["slug"]),

  productCategories: defineTable({
    shopId: v.id("shops"),
    name: v.string(),
    slug: v.optional(v.string()),
    emoji: v.string(),
    tint: v.string(),
    sortOrder: v.number(),
  })
    .index("by_shop", ["shopId", "sortOrder"])
    .index("by_slug", ["slug"]),

  products: defineTable({
    shopId: v.id("shops"),
    categoryId: v.optional(v.id("productCategories")),
    sectionId: v.optional(v.string()),
    name: v.string(),
    description: v.string(),
    price: v.number(),
    discountPercent: v.optional(v.number()),
    emoji: v.string(),
    imageUrl: v.optional(v.string()),
    available: v.boolean(),
    optionGroups: v.array(optionGroup),
  })
    .index("by_shop", ["shopId"])
    .index("by_shop_category", ["shopId", "categoryId"]),

  // One review per user per shop; `add` upserts and refreshes the shop's
  // rating/reviewsCount, so these docs are the source of truth.
  reviews: defineTable({
    shopId: v.id("shops"),
    userId: v.id("users"),
    rating: v.number(),
    comment: v.string(),
  })
    .index("by_shop", ["shopId"])
    .index("by_user_shop", ["userId", "shopId"]),

  drivers: defineTable({
    name: v.string(),
    phone: v.string(),
    active: v.boolean(),
  }),

  orders: defineTable({
    // Guest checkout: visitors can order without an account, so userId is optional.
    userId: v.optional(v.id("users")),
    // "standard" orders come from a shop's menu and always have a shop. "special"
    // orders are free-text/photo requests that may be sent without a shop (e.g.
    // from the cart's "طلب خاص" tab).
    kind: v.optional(v.union(v.literal("standard"), v.literal("special"))),
    shopId: v.optional(v.id("shops")),
    shopName: v.string(),
    // "delivery" (default for older orders) or "pickup" (handled at the branch).
    fulfillment: v.optional(v.union(v.literal("delivery"), v.literal("pickup"))),
    address: v.optional(
      v.object({
        zoneName: v.string(),
        label: v.string(),
        street: v.string(),
        landmark: v.string(),
        location: v.optional(geoPoint),
      }),
    ),
    customerName: v.string(),
    customerPhone: v.string(),
    items: v.array(
      v.object({
        productId: v.id("products"),
        name: v.string(),
        optionsLabel: v.string(),
        unitPrice: v.number(),
        quantity: v.number(),
      }),
    ),
    note: v.string(),
    // "Special" orders (free-text/photo requests) store what the customer asked
    // for here, while `note` stays the extra note used by standard orders.
    description: v.optional(v.string()),
    imageStorageId: v.optional(v.id("_storage")),
    adminNote: v.optional(v.string()),
    estimatedTime: v.optional(v.string()),
    subtotal: v.number(),
    deliveryFee: v.number(),
    total: v.number(),
    payment: v.union(v.literal("cod"), v.literal("vfcash"), v.literal("instapay")),
    status: orderStatus,
    history: v.array(
      v.object({ status: orderStatus, at: v.number(), by: v.optional(v.id("users")) }),
    ),
    driver: v.optional(v.object({ name: v.string(), phone: v.string() })),
  })
    .index("by_user", ["userId"])
    .index("by_status", ["status"]),

  // Pharmacy requests: customers submit what they need (a photo of a prescription
  // and/or free text) instead of browsing a fixed product menu.
  pharmacyRequests: defineTable({
    shopId: v.optional(v.id("shops")),
    userId: v.optional(v.id("users")),
    shopName: v.string(),
    customerName: v.string(),
    customerPhone: v.string(),
    description: v.string(),
    imageStorageId: v.optional(v.id("_storage")),
    status: v.union(
      v.literal("pending"),
      v.literal("accepted"),
      v.literal("rejected"),
      v.literal("delivered"),
      v.literal("cancelled"),
    ),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_shop", ["shopId"])
    .index("by_shop_status", ["shopId", "status"]),
});
