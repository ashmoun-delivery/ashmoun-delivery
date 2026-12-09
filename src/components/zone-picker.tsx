import type { Doc, Id } from "@/convex/_generated/dataModel";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { AppText } from "./app-text";
import { colors, formatPrice, radius, space } from "@/theme";

export function ZonePicker({
  zones,
  value,
  onChange,
}: {
  zones: Doc<"zones">[] | undefined;
  value: Id<"zones"> | null;
  onChange: (zone: Doc<"zones">) => void;
}) {
  if (zones === undefined) return <ActivityIndicator color={colors.primary} />;
  return (
    <View style={styles.block}>
      <AppText variant="caption" tone="muted">
        منطقة التوصيل
      </AppText>
      <View style={styles.grid}>
        {zones.map((z) => {
          const selected = value === z._id;
          return (
            <Pressable
              key={z._id}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => onChange(z)}
              style={[styles.item, selected && styles.itemOn]}>
              <View style={styles.itemText}>
                <AppText variant="subtitle" tone={selected ? "onPrimary" : "ink"} numberOfLines={1}>
                  {z.name}
                </AppText>
                <AppText variant="caption" tone={selected ? "onPrimary" : "muted"}>
                  {formatPrice(z.deliveryFee)} توصيل
                </AppText>
              </View>
              {selected ? <AppText tone="onPrimary">✓</AppText> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.xs },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.xs },
  item: {
    flexBasis: "48%",
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: space.sm,
  },
  itemOn: { borderColor: colors.primary, backgroundColor: colors.primary },
  itemText: { gap: 2, flex: 1 },
});
