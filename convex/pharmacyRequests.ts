import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { action, mutation, query } from "./_generated/server";

const MAX_DESCRIPTION = 500;

export const create = mutation({
  args: {
    shopId: v.optional(v.id("shops")),
    description: v.string(),
    imageStorageId: v.optional(v.id("_storage")),
    customerName: v.optional(v.string()),
    customerPhone: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    let shopName = "";
    if (args.shopId !== undefined) {
      const shop = await ctx.db.get(args.shopId);
      if (shop === null) throw new ConvexError("المحل غير موجود");
      shopName = shop.name;
    }

    const description = args.description.trim();
    if (description.length === 0 && args.imageStorageId === undefined) {
      throw new ConvexError("الرجاء كتابة ما تحتاجه أو رفع صورة");
    }
    if (description.length > MAX_DESCRIPTION) {
      throw new ConvexError(`يجب أن يكون الوصف أقل من ${MAX_DESCRIPTION} حرفًا`);
    }

    return await ctx.db.insert("pharmacyRequests", {
      shopId: args.shopId,
      userId: userId as Id<"users"> | undefined,
      shopName: shopName,
      customerName: args.customerName?.trim() ?? "",
      customerPhone: args.customerPhone?.trim() ?? "",
      description,
      imageStorageId: args.imageStorageId ?? undefined,
      status: "pending",
      createdAt: Date.now(),
    });
  },
});

// Decode the base64 payload the client sends. `fetch` only accepts http(s)
// URLs in the Convex runtime, so a `data:` URL won't work here.
function base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

// Trust the bytes over the client's label: expo-image-picker can hand back
// JPEG data while reporting the original (e.g. PNG) MIME type.
function sniffImageMimeType(bytes: Uint8Array, fallback: string): string {
  const startsWith = (...signature: number[]) =>
    bytes.length >= signature.length && signature.every((value, index) => bytes[index] === value);
  if (startsWith(0xff, 0xd8, 0xff)) return "image/jpeg";
  if (startsWith(0x89, 0x50, 0x4e, 0x47)) return "image/png";
  if (startsWith(0x47, 0x49, 0x46)) return "image/gif";
  if (startsWith(0x52, 0x49, 0x46, 0x46)) return "image/webp";
  return fallback.startsWith("image/") ? fallback : "image/jpeg";
}

export const uploadImage = action({
  args: {
    imageBase64: v.string(),
    imageMimeType: v.string(),
  },
  handler: async (ctx, args) => {
    const bytes = base64ToBytes(args.imageBase64);
    const blob = new Blob([bytes], {
      type: sniffImageMimeType(bytes, args.imageMimeType),
    });
    return await ctx.storage.store(blob);
  },
});

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return [];
    return await ctx.db
      .query("pharmacyRequests")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(50);
  },
});

type PharmacyRequest = Doc<"pharmacyRequests">;

export const statusLabel = (status: PharmacyRequest["status"]): string => {
  const labels: Record<PharmacyRequest["status"], string> = {
    pending: "قيد الانتظار",
    accepted: "تم القبول",
    rejected: "تم الرفض",
    delivered: "تم التسليم",
    cancelled: "ملغى",
  };
  return labels[status];
};
