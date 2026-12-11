import Ionicons from "@expo/vector-icons/Ionicons";
import { useQuery } from "convex/react";
import { StyleSheet, View } from "react-native";
import { api } from "@/convex/_generated/api";
import { AppText } from "@/components/app-text";
import { colors, radius, space } from "@/theme";

export function DeliveryPausedBanner() {
  const delivery = useQuery(api.delivery.get);
  if (!delivery?.paused) return null;
  return (
    <View style={styles.paused} role="alert">
      <View style={styles.title}>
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
  title: { flexDirection: "row", alignItems: "center", gap: space.xs },
  paused: { gap: 2, padding: space.md, borderRadius: radius.md, backgroundColor: colors.dangerSoft },
});
