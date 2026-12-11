import type { Doc } from "@/convex/_generated/dataModel";
import { normalizeSearch } from "@/convex/lib/search";

export function textMatches(text: string, query: string) {
  const term = normalizeSearch(query.trim());
  return term === "" || normalizeSearch(text).includes(term);
}

export function shopMatches(shop: Pick<Doc<"shops">, "name" | "description">, query: string) {
  return textMatches(`${shop.name} ${shop.description}`, query);
}
