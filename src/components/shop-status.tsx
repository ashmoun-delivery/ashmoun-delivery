import type { Doc } from "@/convex/_generated/dataModel";
import { formatMinute, isOpenAt, todayRanges } from "@/convex/lib/hours";
import { Pill } from "./pill";

export function shopState(shop: Pick<Doc<"shops">, "hours" | "paused">, now: number) {
  if (shop.paused) return "paused" as const;
  return isOpenAt(shop.hours, now) ? ("open" as const) : ("closed" as const);
}

const badge = {
  open: { label: "مفتوح", tone: "success" },
  closed: { label: "مقفول", tone: "danger" },
  paused: { label: "واقف مؤقتاً", tone: "warning" },
} as const;

export function ShopStatusBadge({ state, onTint = false }: { state: ReturnType<typeof shopState>; onTint?: boolean }) {
  return <Pill {...badge[state]} onSurface={onTint} />;
}

export function todayHoursLabel(shop: Pick<Doc<"shops">, "hours">, now: number) {
  const ranges = todayRanges(shop.hours, now);
  if (ranges.length === 0) return "إجازة النهارده";
  if (ranges.some((r) => r.open === r.close)) return "مفتوح 24 ساعة";
  return ranges.map((r) => `${formatMinute(r.open)} - ${formatMinute(r.close)}`).join("، ");
}
