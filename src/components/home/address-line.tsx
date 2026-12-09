import Ionicons from "@expo/vector-icons/Ionicons";
import { useQuery } from "convex/react";
import { router } from "expo-router";
import { Pressable, StyleSheet } from "react-native";
import { api } from "@/convex/_generated/api";
import { AppText } from "@/components/app-text";
import { colors, formatPrice, radius, space } from "@/theme";

export function AddressLine() {
  const addresses = useQuery(api.addresses.mine);
  const address = addresses?.find((a) => a.isDefault) ?? addresses?.[0];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="غير عنوان التوصيل"
      onPress={() => router.navigate("/profile")}
      style={styles.pill}>
      <Ionicons name="location" size={16} color={colors.primary} />
      <AppText variant="caption" numberOfLines={1} style={styles.text}>
        {address ? `${address.label} · ${address.zoneName}` : "..."}
      </AppText>
      {address ? (
        <AppText variant="caption" tone={address.zoneActive ? "muted" : "danger"}>
          {address.zoneActive ? `التوصيل ${formatPrice(address.deliveryFee)}` : "التوصيل متوقف هنا"}
        </AppText>
      ) : null}
      <Ionicons name="chevron-back" size={14} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    marginTop: space.sm,
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    alignSelf: "flex-start",
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  text: { flexShrink: 1 },
});
