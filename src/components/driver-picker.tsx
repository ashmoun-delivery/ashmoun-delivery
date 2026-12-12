import { useQuery } from "convex/react";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { AppText } from "@/components/app-text";
import { colors, radius, space } from "@/theme";

/** The drivers who can take an order, with the only one picked already when there is just one. */
export function useDriverChoice() {
  const all = useQuery(api.admin.drivers);
  const [pickedId, pick] = useState<Id<"drivers"> | null>(null);
  const drivers = all?.filter((d) => d.active) ?? [];
  const selected = drivers.find((d) => d._id === pickedId) ?? (drivers.length === 1 ? drivers[0] : undefined);
  return { loading: all === undefined, drivers, selected, pick };
}

type Props = { choice: ReturnType<typeof useDriverChoice>; busyPhones?: string[] };

export function DriverPicker({ choice: { loading, drivers, selected, pick }, busyPhones }: Props) {
  if (!loading && drivers.length === 0) return <AppText tone="muted">مفيش مندوبين متاحين</AppText>;
  return drivers.map((driver) => {
    const on = driver._id === selected?._id;
    const busy = busyPhones?.includes(driver.phone);
    return (
      <Pressable
        key={driver._id}
        accessibilityRole="radio"
        accessibilityState={{ selected: on }}
        aria-checked={on}
        onPress={() => pick(driver._id)}
        style={[styles.option, on && styles.optionOn]}>
        <View style={[styles.radio, on && styles.radioOn]} />
        <View style={styles.flex}>
          <AppText variant="subtitle">{driver.name}</AppText>
          <AppText variant="caption" tone="muted">
            {driver.phone}
          </AppText>
        </View>
        {busy === undefined ? null : (
          <AppText variant="caption" tone={busy ? "mutedInk" : "successInk"}>
            {busy ? "معاه طلب" : "متاح"}
          </AppText>
        )}
      </Pressable>
    );
  });
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  optionOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.faint },
  radioOn: { borderColor: colors.primary, backgroundColor: colors.primary },
});
