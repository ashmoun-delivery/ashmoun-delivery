import { isShopOpen } from "@/convex/lib/hours";
import type { Doc } from "@/convex/_generated/dataModel";

// Matches أحمد/احمد, مدرسة/مدرسه, على/علي and Latin case.
export function normalizeSearch(text: string) {
  return text.toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
}

export function shopMatches(shop: Pick<Doc<"shops">, "name" | "description">, query: string) {
  const term = normalizeSearch(query.trim());
  return term === "" || normalizeSearch(`${shop.name} ${shop.description}`).includes(term);
}

export function openFirst<T extends Pick<Doc<"shops">, "hours" | "paused">>(shops: T[], now: number) {
  return [...shops].sort((a, b) => Number(isShopOpen(b, now)) - Number(isShopOpen(a, now)));
}
