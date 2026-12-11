import Ionicons from "@expo/vector-icons/Ionicons";
import { useConvexAuth, useQuery } from "convex/react";
import { router, useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { api } from "@/convex/_generated/api";
import { AppText } from "@/components/app-text";
import { DELIVERY_AREA } from "@/constants";
import { addressName } from "@/lib/address";
import { colors, radius, space } from "@/theme";

export function HomeHeader() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { isAuthenticated } = useConvexAuth();
  const addresses = useQuery(api.addresses.mine, isAuthenticated ? {} : "skip");
  const address = addresses?.[0];

  const place = !isAuthenticated
    ? DELIVERY_AREA
    : address
      ? `التوصيل إلى ${addressName(address)}`
      : "حدد عنوان التوصيل";

  return (
    <View>
      {focused ? <StatusBar style="light" /> : null}
      <View style={[styles.header, { paddingTop: insets.top + space.sm }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityHint={isAuthenticated ? "يفتح عناوينك" : "يفتح تسجيل الدخول"}
          onPress={() => router.push(isAuthenticated ? "/addresses" : "/sign-in")}
          style={({ pressed }) => [styles.address, pressed && styles.pressed]}>
          <AppText variant="title" tone="onPrimary" numberOfLines={1} style={styles.place}>
            {place}
          </AppText>
          <Ionicons name="chevron-down" size={20} color={colors.onPrimary} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="دور على أكلة أو محل"
          onPress={() => router.navigate({ pathname: "/search", params: { focus: String(Date.now()) } })}
          style={({ pressed }) => [styles.search, pressed && styles.pressed]}>
          <Ionicons name="search" size={20} color={colors.muted} />
          <AppText tone="muted">دور على أكلة أو محل</AppText>
        </Pressable>
      </View>
      <Wave />
    </View>
  );
}

function Wave() {
  return (
    <Svg width="100%" height={12} viewBox="0 0 300 12" preserveAspectRatio="none" style={styles.wave} aria-hidden>
      <Path d="M0 0 H300 V5 C270 1 245 1 215 5 C180 10 150 11 110 6 C75 2 40 3 0 9 Z" fill={colors.primary} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: colors.primary, paddingHorizontal: space.lg, paddingBottom: space.sm, gap: space.sm },
  address: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: space.xs, alignSelf: "flex-start", maxWidth: "100%" },
  place: { flexShrink: 1 },
  pressed: { opacity: 0.85 },
  search: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  wave: { marginTop: -1 },
});
