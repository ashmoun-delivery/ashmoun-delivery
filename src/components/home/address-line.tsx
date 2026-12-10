import Ionicons from "@expo/vector-icons/Ionicons";
import { useConvexAuth, useQuery } from "convex/react";
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { api } from "@/convex/_generated/api";
import { AppText } from "@/components/app-text";
import { DELIVERY_AREA } from "@/constants";
import { colors, formatPrice, radius, space } from "@/theme";

export function AddressLine() {
  const { isAuthenticated } = useConvexAuth();
  const addresses = useQuery(api.addresses.mine, isAuthenticated ? {} : "skip");
  const delivery = useQuery(api.delivery.get);
  const address = addresses?.[0];

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="غير عنوان التوصيل"
          disabled={!isAuthenticated}
          onPress={() => router.push("/addresses")}
          style={styles.address}>
          <AppText variant="caption" tone="muted">
            {address ? "التوصيل إلى" : "منطقة التوصيل"}
          </AppText>
          <View style={styles.line}>
            <Ionicons name="location" size={16} color={colors.primary} />
            <AppText variant="subtitle" numberOfLines={1} style={styles.text}>
              {address ? `${address.label} · ${address.street}` : DELIVERY_AREA}
            </AppText>
            {isAuthenticated ? <Ionicons name="chevron-down" size={14} color={colors.muted} /> : null}
          </View>
        </Pressable>
        {delivery && !delivery.paused ? (
          <View style={styles.fee}>
            <AppText variant="caption" tone="primaryInk">
              توصيل {formatPrice(delivery.fee)}
            </AppText>
          </View>
        ) : null}
      </View>
      {delivery?.paused ? <DeliveryPausedBanner /> : null}
    </View>
  );
}

function DeliveryPausedBanner() {
  return (
    <View style={styles.paused} role="alert">
      <View style={styles.pausedTitle}>
        <Ionicons name="ban" size={18} color={colors.dangerInk} />
        <AppText variant="subtitle" tone="dangerInk">
          التوصيل واقف دلوقتي
        </AppText>
      </View>
      <AppText variant="caption" tone="dangerInk">
        تقدر تتفرج على المحلات، والطلب هيرجع أول ما التوصيل يشتغل.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  row: { flexDirection: "row", alignItems: "center", gap: space.sm },
  address: { flex: 1, minHeight: 44, justifyContent: "center" },
  line: { flexDirection: "row", alignItems: "center", gap: space.xs },
  text: { flexShrink: 1 },
  fee: { paddingHorizontal: space.md, paddingVertical: space.xs, borderRadius: radius.pill, backgroundColor: colors.primarySoft },
  pausedTitle: { flexDirection: "row", alignItems: "center", gap: space.xs },
  paused: { gap: 2, padding: space.md, borderRadius: radius.md, backgroundColor: colors.dangerSoft },
});
