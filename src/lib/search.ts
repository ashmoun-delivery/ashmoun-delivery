import { normalizeSearch } from "@/convex/lib/search";

export function textMatches(text: string, query: string) {
  const term = normalizeSearch(query.trim());
  return term === "" || normalizeSearch(text).includes(term);
}
