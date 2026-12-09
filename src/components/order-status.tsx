import { useQuery } from "convex/react";
import { StyleSheet, View } from "react-native";
import { api } from "@/convex/_generated/api";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { statusLabels, type OrderStatus } from "@/convex/lib/orderStatus";
import { colors, fonts, radius, space } from "@/theme";
import { AppText } from "./app-text";
import { PhotoBox } from "./photo-box";
import { Pill, type PillTone } from "./pill";

const pillTone = {
  created: "warning",
  confirmed: "primary",
  with_driver: "primary",
  delivered: "success",
  returned: "danger",
  cancelled: "muted",
} as const satisfies Record<OrderStatus, PillTone>;

export function StatusPill({ status }: { status: OrderStatus }) {
  return <Pill label={statusLabels[status]} tone={pillTone[status]} />;
}

export type ActiveStatus = Extract<OrderStatus, "created" | "confirmed" | "with_driver">;

export function isActive(status: OrderStatus): status is ActiveStatus {
  return status === "created" || status === "confirmed" || status === "with_driver";
}

export const statusLook = {
  created: { emoji: "🧾", title: "مستنيين المحل يأكد طلبك", short: "مستني تأكيد المحل", color: colors.warningInk },
  confirmed: { emoji: "👨‍🍳", title: "المحل بيجهز طلبك", short: "بيتجهز", color: colors.primaryInk },
  with_driver: { emoji: "🛵", title: "المندوب في الطريق ليك", short: "في الطريق", color: colors.primaryInk },
  delivered: { emoji: "✅", title: "وصل، بالهنا والشفا", short: "وصل", color: colors.successInk },
  returned: { emoji: "↩️", title: "الطلب رجع للمحل", short: "رجع", color: colors.mutedInk },
  cancelled: { emoji: "✖️", title: "الطلب اتلغى", short: "اتلغى", color: colors.mutedInk },
} as const satisfies Record<OrderStatus, { emoji: string; title: string; short: string; color: string }>;

const stepOf = { created: 1, confirmed: 2, with_driver: 3 } as const satisfies Record<ActiveStatus, number>;

/** Share of the way to the door, for progress bars on active orders. */
export function orderProgress(status: ActiveStatus) {
  return stepOf[status] / 4;
}

const steps = [
  { emoji: "🧾", label: "اتبعت" },
  { emoji: "👨‍🍳", label: "بيتجهز" },
  { emoji: "🛵", label: "في الطريق" },
  { emoji: "🏠", label: "وصل" },
] as const;

export function OrderSteps({ status }: { status: ActiveStatus }) {
  const reached = stepOf[status];
  const cell = 100 / steps.length;
  return (
    <View style={styles.steps} accessibilityLabel={`الخطوة ${reached} من ${steps.length}: ${statusLabels[status]}`}>
      <View style={[styles.track, { start: `${cell / 2}%`, end: `${cell / 2}%` }]} />
      <View style={[styles.track, styles.trackDone, { start: `${cell / 2}%`, width: `${(reached - 1) * cell}%` }]} />
      {steps.map((step, index) => {
        const done = index < reached;
        return (
          <View key={step.label} style={styles.stepCell}>
            <View style={[styles.stepIcon, done && styles.stepIconDone]}>
              <AppText style={styles.stepEmoji}>{step.emoji}</AppText>
            </View>
            <AppText variant="caption" tone={done ? "ink" : "muted"} style={done && styles.stepLabelDone}>
              {step.label}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

/** The shop's photo for an order card; every caller shares one subscription to the shop list. */
export function ShopPhoto({ shopId, size, faded = false }: { shopId: Id<"shops">; size: number; faded?: boolean }) {
  const shop = useQuery(api.catalog.shops, {})?.find((s) => s._id === shopId);
  return (
    <PhotoBox
      imageUrl={shop?.imageUrl}
      emoji={shop?.emoji ?? "🛍️"}
      tint={shop?.tint ?? colors.primarySoft}
      size={size}
      style={faded && styles.faded}
    />
  );
}

export function ProgressBar({ value, track = colors.border }: { value: number; track?: string }) {
  return (
    <View style={[styles.bar, { backgroundColor: track }]}>
      <View style={[styles.barFill, { width: `${Math.round(value * 100)}%` }]} />
    </View>
  );
}

const flow: OrderStatus[] = ["created", "confirmed", "with_driver", "delivered"];

const timeFormat = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
  timeZone: "Africa/Cairo",
  hour: "numeric",
  minute: "2-digit",
});

export function OrderTimeline({ order }: { order: Pick<Doc<"orders">, "status" | "history"> }) {
  const reachedAt = new Map(order.history.map((h) => [h.status, h.at]));
  const ended = order.status === "returned" || order.status === "cancelled";
  const steps = ended ? [...flow.filter((s) => reachedAt.has(s)), order.status] : flow;

  return (
    <View style={styles.timeline}>
      {steps.map((status, index) => {
        const at = reachedAt.get(status);
        const done = at !== undefined;
        const current = status === order.status;
        const failed = current && ended;
        const last = index === steps.length - 1;
        const nextFailed = ended && index === steps.length - 2;
        return (
          <View key={status} style={[styles.step, last && styles.lastStep]}>
            <View style={styles.rail}>
              <View
                style={[
                  styles.dot,
                  done && styles.dotDone,
                  current && styles.dotCurrent,
                  failed && styles.dotFailed,
                ]}
              />
              {last ? null : (
                <View style={[styles.line, reachedAt.has(steps[index + 1]) && !nextFailed && styles.lineDone]} />
              )}
            </View>
            <View style={[styles.stepBody, last && styles.lastStepBody]}>
              <AppText variant={current ? "subtitle" : "body"} tone={done ? (failed ? "danger" : "ink") : "muted"}>
                {statusLabels[status]}
              </AppText>
              {at !== undefined ? (
                <AppText variant="caption" tone="muted">
                  {timeFormat.format(at)}
                </AppText>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const STEP_ICON = 34;

const styles = StyleSheet.create({
  steps: { flexDirection: "row", alignItems: "flex-start" },
  stepCell: { flex: 1, alignItems: "center", gap: space.xs },
  track: { position: "absolute", top: STEP_ICON / 2 - 1.5, height: 3, backgroundColor: colors.border },
  trackDone: { backgroundColor: colors.primary },
  stepIcon: {
    width: STEP_ICON,
    height: STEP_ICON,
    borderRadius: STEP_ICON / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.border,
  },
  stepIconDone: { backgroundColor: colors.primary },
  stepEmoji: { fontSize: 16, lineHeight: 24 },
  stepLabelDone: { fontFamily: fonts.bold },
  faded: { opacity: 0.5 },
  bar: { height: 6, borderRadius: radius.pill, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: radius.pill, backgroundColor: colors.primary },
  timeline: { gap: 0 },
  step: { flexDirection: "row", gap: space.md, minHeight: 56 },
  rail: { alignItems: "center", width: 20 },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: colors.faint, backgroundColor: colors.surface },
  dotDone: { borderColor: colors.primary, backgroundColor: colors.primary },
  dotCurrent: { width: 20, height: 20, borderRadius: 10, borderWidth: 4, borderColor: colors.primarySoft },
  dotFailed: { backgroundColor: colors.danger, borderColor: colors.dangerSoft },
  line: { flex: 1, width: 2, backgroundColor: colors.border, marginVertical: 2 },
  lineDone: { backgroundColor: colors.primary },
  stepBody: { flex: 1, paddingBottom: space.md },
  lastStep: { minHeight: 0 },
  lastStepBody: { paddingBottom: 0 },
});
