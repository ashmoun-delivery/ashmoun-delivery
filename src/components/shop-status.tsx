import { StyleSheet, View } from "react-native";
import type { Doc } from "@/convex/_generated/dataModel";
import { formatMinute, isOpenAt, todayRanges } from "@/convex/lib/hours";
import { colors, radius, space } from "@/theme";
import { AppText } from "./app-text";

export function shopState(shop: Pick<Doc<"shops">, "hours" | "paused">, now: number) {
  if (shop.paused) return "paused" as const;
  return isOpenAt(shop.hours, now) ? ("open" as const) : ("closed" as const);
}

const badge = {
  open: { label: "مفتوح", ink: colors.successInk, background: colors.successSoft },
  closed: { label: "مغلق", ink: colors.dangerInk, background: colors.dangerSoft },
  paused: { label: "متوقف مؤقتًا", ink: colors.warningInk, background: colors.warningSoft },
} as const;

export function ShopStatusBadge({ state, onTint = false, transparent = false }: { state: ReturnType<typeof shopState>; onTint?: boolean; transparent?: boolean }) {
  const { label, ink, background } = badge[state];
  return (
    <View style={[styles.badge, transparent && styles.badgeTransparent, { backgroundColor: transparent ? "transparent" : onTint ? colors.surface : background }]}>
      <AppText variant="caption" style={{ color: ink }}>
        {label}
      </AppText>
    </View>
  );
}

export function todayHoursLabel(shop: Pick<Doc<"shops">, "hours">, now: number) {
  const ranges = todayRanges(shop.hours, now);
  if (ranges.length === 0) return "إجازة اليوم";
  if (ranges.some((r) => r.open === r.close)) return "مفتوح 24 ساعة";
  return ranges.map((r) => `${formatMinute(r.open)} – ${formatMinute(r.close)}`).join("، ");
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: space.sm, paddingVertical: 2, borderRadius: radius.pill, alignSelf: "flex-start" },
  badgeTransparent: { paddingHorizontal: 0, paddingVertical: 0 },
});
