import Ionicons from "@expo/vector-icons/Ionicons";
import { useConvexAuth, useQuery } from "convex/react";
import { router, useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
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

const WAVE_HEIGHT = 14;

function Wave() {
  const [width, setWidth] = useState(0);
  const bump = { transform: [{ scaleX: (width * 0.62) / (WAVE_HEIGHT * 2) }] };
  return (
    <View style={styles.wave} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} aria-hidden>
      {width > 0 ? (
        <>
          <View style={[styles.bump, bump, { left: width * 0.3 - WAVE_HEIGHT }]} />
          <View style={[styles.bump, bump, { left: width * 0.74 - WAVE_HEIGHT }]} />
        </>
      ) : null}
    </View>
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
  wave: { height: WAVE_HEIGHT, overflow: "hidden" },
  bump: {
    position: "absolute",
    top: -WAVE_HEIGHT,
    width: WAVE_HEIGHT * 2,
    height: WAVE_HEIGHT * 2,
    borderRadius: WAVE_HEIGHT,
    backgroundColor: colors.primary,
  },
});
