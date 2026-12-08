import Ionicons from "@expo/vector-icons/Ionicons";
import { useQuery } from "convex/react";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from "react-native";
import { api } from "@/convex/_generated/api";
import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { StatusPill } from "@/components/order-status";
import { orderCode } from "@/lib/order-code";
import { useGuestOrders } from "@/lib/guest-orders";
import type { Id } from "@/convex/_generated/dataModel";
import { colors, formatPrice, radius, space } from "@/theme";
import { ScreenHeader } from "@/components/screen-header";

const dateFormat = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
  timeZone: "Africa/Cairo",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

export default function Orders() {
  const { refresh } = useLocalSearchParams<{ refresh?: string }>();
  const orders = useQuery(api.orders.mine);
  const serverGuestOrders = useQuery(api.orders.guestOrders);
  const guestOrders = useGuestOrders((state) => state.orders);
  const hydrated = useGuestOrders((state) => state.hydrated);

  const isLoading = orders === undefined || serverGuestOrders === undefined || !hydrated;
  const serverOrders = orders ?? [];
  const serverGuestOrdersList = serverGuestOrders ?? [];

  // Combine server orders with guest orders, avoiding duplicates
  const allOrders = useMemo(() => {
    const serverOrderIds = new Set(serverOrders.map((o) => String(o._id)));
    const serverGuestOrderIds = new Set(serverGuestOrdersList.map((o) => String(o._id)));
    const allServerIds = new Set([...serverOrderIds, ...serverGuestOrderIds]);
    const uniqueGuestOrders = guestOrders.filter((o) => !allServerIds.has(String(o._id)));
    // Sort all orders by creation time descending
    return [...serverOrders, ...serverGuestOrdersList, ...uniqueGuestOrders].sort((a, b) => b._creationTime - a._creationTime);
  }, [serverOrders, serverGuestOrdersList, guestOrders]);

  if (isLoading) return <ActivityIndicator style={styles.loading} color={colors.primary} />;

  return (
    <View style={{ paddingTop: space.md }}>
      <ScreenHeader
        title="طلباتي"
        showBack={false}
        backHref="/"
        rightElement={
          <Pressable accessibilityRole="button" accessibilityLabel="العودة" onPress={() => router.replace("/")}>
            <Ionicons name="chevron-forward" size={24} color={colors.ink} />
          </Pressable>
        }
      />
      <FlatList
      data={allOrders}
      keyExtractor={(o) => String(o._id)}
      contentContainerStyle={styles.list}
      ListEmptyComponent={
        <View style={styles.empty}>
          <AppText style={styles.emptyEmoji}>🧾</AppText>
          <AppText tone="muted">لا توجد طلبات حتى الآن</AppText>
          <Button kind="secondary" label="تصفّح واطلب" onPress={() => router.navigate("/")} />
        </View>
      }
      renderItem={({ item }) => {
        const ended = item.status === "cancelled" || item.status === "returned";
        const isGuest = item.userId === undefined;
        const isSpecial = item.kind === "special";
        return (
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push({ pathname: "/order/[id]", params: { id: String(item._id) } })}
            style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
            <View style={styles.row}>
              <AppText variant="subtitle" numberOfLines={1}>
                {item.shopName} {isGuest && <AppText variant="caption" tone="muted">(زائر)</AppText>}
              </AppText>
              <StatusPill status={item.status as any} />
            </View>
            <AppText variant="caption" tone="muted" numberOfLines={1}>
              {isSpecial
                ? item.description || "طلب خاص"
                : item.items.map((i) => `${i.quantity} ${i.name}`).join("، ")}
            </AppText>
            <View style={styles.row}>
              <AppText variant="caption" tone="muted">
                {orderCode(String(item._id))} · {dateFormat.format(item._creationTime)}
              </AppText>
              <View style={styles.totalRow}>
                {isSpecial ? (
                  <AppText variant="caption" tone="primary">
                    طلب خاص
                  </AppText>
                ) : (
                  <AppText variant="subtitle" tone={ended ? "muted" : "primary"} style={ended && styles.struck}>
                    {formatPrice(item.total)}
                  </AppText>
                )}
                <Ionicons name="chevron-back" size={16} color={colors.faint} />
              </View>
            </View>
          </Pressable>
        );
      }}
    />
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: space.xxl },
  list: { paddingTop: space.xxl, paddingHorizontal: space.lg, gap: space.xl },
  empty: { alignItems: "center", gap: space.sm, paddingVertical: space.xxl },
  emptyEmoji: { fontSize: 48, lineHeight: 64 },
  card: {
    gap: space.xs,
    padding: space.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: { opacity: 0.85 },
  totalRow: { flexDirection: "row", alignItems: "center", gap: space.xs },
  struck: { textDecorationLine: "line-through" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: space.sm },
});
