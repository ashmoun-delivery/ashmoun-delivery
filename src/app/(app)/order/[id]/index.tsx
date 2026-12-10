import Ionicons from "@expo/vector-icons/Ionicons";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { Stack, useIsFocused, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { canCustomerCancel, expectedArrival } from "@/convex/lib/orderStatus";
import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { DishNote } from "@/components/dish-note";
import { isActive, OrderSteps, statusLook } from "@/components/order-status";
import { SignedOut } from "@/components/signed-out";
import { StarRating } from "@/components/star-rating";
import { Unavailable } from "@/components/unavailable";
import { SUPPORT_WHATSAPP } from "@/constants";
import { confirm } from "@/lib/confirm";
import { errorMessage } from "@/lib/errors";
import { arrivalLabel } from "@/lib/eta";
import { useOrderAgain } from "@/lib/order-again";
import { orderCode } from "@/lib/order-code";
import { showToast } from "@/lib/toast";
import { useNow } from "@/lib/use-now";
import { card, colors, fonts, formatPrice, radius, space } from "@/theme";
import { cairoFormat } from "@/lib/cairo-time";

const timeFormat = cairoFormat({
  hour: "numeric",
  minute: "2-digit",
});

function heroNote(order: Doc<"orders">, now: number) {
  switch (order.status) {
    case "created":
      return "في العادة بياخد دقيقتين";
    case "delivered": {
      const at = order.history.findLast((h) => h.status === "delivered")?.at;
      return at === undefined ? order.shopName : `${timeFormat(at)} · ${order.shopName}`;
    }
    case "cancelled":
      return "مفيش أي مبلغ عليك";
    case "confirmed":
    case "with_driver": {
      const arrival = expectedArrival(order);
      return arrival === null ? order.shopName : `${arrivalLabel(arrival, now)} · ${order.shopName}`;
    }
    case "returned":
      return order.shopName;
    default: {
      const _exhaustive: never = order.status;
      return _exhaustive;
    }
  }
}

function supportLink(order: Doc<"orders">) {
  return `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(`طلب ${orderCode(order._id)} من ${order.shopName}`)}`;
}

function paymentLine(order: Doc<"orders">) {
  switch (order.status) {
    case "created":
    case "confirmed":
      return { title: "كاش عند الاستلام", note: "بتدفع للمندوب لما الطلب يوصلك" };
    case "with_driver":
      return { title: `جهّز ${formatPrice(order.total)} كاش`, note: "بتدفع للمندوب لما الطلب يوصلك" };
    case "delivered":
      return { title: `دفعت ${formatPrice(order.total)} كاش`, note: null };
    case "cancelled":
    case "returned":
      return null;
    default: {
      const _exhaustive: never = order.status;
      return _exhaustive;
    }
  }
}

export default function OrderTracking() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isLoading, isAuthenticated } = useConvexAuth();
  const order = useQuery(api.orders.get, isAuthenticated ? { orderId: id } : "skip");
  const cancel = useMutation(api.orders.cancel);
  const { orderAgain, pendingId } = useOrderAgain();
  const [cancelling, setCancelling] = useState(false);
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const now = useNow();

  if (!isLoading && !isAuthenticated) {
    return <SignedOut emoji="🧾" title="سجل الدخول عشان تشوف طلبك" message="الطلب محفوظ في حسابك، سجل بنفس الرقم." />;
  }
  if (order === undefined) return <ActivityIndicator style={styles.loading} color={colors.primary} />;
  if (order === null) return <Unavailable message="الطلب ده مش موجود" />;

  const look = statusLook[order.status];
  const driver = order.status === "with_driver" ? order.driver : undefined;
  const reordering = pendingId === order._id;
  const payment = paymentLine(order);

  async function onCancel() {
    if (!order) return;
    const sure = await confirm({
      title: "تلغي الطلب؟",
      message: `هنلغي طلبك من ${order.shopName}.`,
      confirmLabel: "إلغاء الطلب",
    });
    if (!sure) return;
    setCancelling(true);
    try {
      await cancel({ orderId: order._id });
      showToast({ message: "اتلغى طلبك", icon: "✖️" });
    } catch (e) {
      showToast({ message: errorMessage(e), tone: "error" });
    } finally {
      setCancelling(false);
    }
  }

  function call(phone: string) {
    Linking.openURL(`tel:${phone}`).catch(() =>
      showToast({ message: `الجهاز ده مش بيدعم الاتصال، رقم المندوب ${phone}`, tone: "error" }),
    );
  }

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + space.xl }}>
      <Stack.Screen
        options={{
          title: `طلب ${orderCode(order._id)}`,
          headerStyle: { backgroundColor: look.color },
          headerTintColor: colors.onPrimary,
          headerTitleStyle: { fontFamily: fonts.medium, fontSize: 15, color: "rgba(255, 255, 255, 0.85)" },
        }}
      />
      {focused ? <StatusBar style="light" /> : null}
      <View style={[styles.hero, { backgroundColor: look.color }]}>
        <View style={styles.heroBadge}>
          <AppText style={styles.heroEmoji}>{look.emoji}</AppText>
        </View>
        <AppText variant="title" tone="onPrimary" accessibilityRole="header">
          {look.title}
        </AppText>
        <AppText tone="onPrimary" style={styles.heroNote}>
          {heroNote(order, now)}
        </AppText>
      </View>

      <View style={styles.body}>
        {isActive(order.status) ? <OrderSteps status={order.status} /> : null}

        {order.status === "delivered" ? (
          <>
            <View style={[styles.card, styles.center]}>
              <AppText variant="subtitle">{order.rating === undefined ? "إيه رأيك في الطلب؟" : "تقييمك للطلب"}</AppText>
              <StarRating orderId={order._id} rating={order.rating} />
            </View>
            <Button label="اطلب نفس الطلب تاني" loading={reordering} onPress={() => void orderAgain(order._id)} />
          </>
        ) : null}

        {order.status === "cancelled" || order.status === "returned" ? (
          <Button
            kind="secondary"
            label={`اطلب من ${order.shopName} تاني`}
            loading={reordering}
            onPress={() => void orderAgain(order._id)}
          />
        ) : null}

        {driver ? (
          <View style={[styles.card, styles.row]}>
            <View style={styles.avatar}>
              <AppText style={styles.avatarEmoji}>👤</AppText>
            </View>
            <View style={styles.grow}>
              <AppText variant="subtitle">{driver.name}</AppText>
              <AppText variant="caption" tone="muted">
                مندوب التوصيل
              </AppText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`اتصل بالمندوب ${driver.name}`}
              onPress={() => call(driver.phone)}
              style={({ pressed }) => [styles.callButton, pressed && styles.pressed]}>
              <Ionicons name="call" size={20} color={colors.onPrimary} />
            </Pressable>
          </View>
        ) : null}

        <View style={styles.card}>
          <View style={styles.row}>
            <AppText variant="subtitle" style={styles.grow}>
              {order.shopName}
            </AppText>
            <AppText variant="subtitle" tone="primary">
              {formatPrice(order.total)}
            </AppText>
          </View>
          {order.items.map((item, index) => (
            <View key={`${item.productId}-${index}`} style={styles.itemRow}>
              <View style={styles.qty}>
                <AppText variant="caption" style={styles.qtyLabel}>
                  {item.quantity}×
                </AppText>
              </View>
              <View style={styles.grow}>
                <AppText>
                  {item.name}
                  {item.optionsLabel ? (
                    <AppText variant="caption" tone="muted">
                      {` · ${item.optionsLabel}`}
                    </AppText>
                  ) : null}
                </AppText>
                <DishNote note={item.note} />
              </View>
              <AppText variant="caption" tone="muted">
                {formatPrice(item.unitPrice * item.quantity)}
              </AppText>
            </View>
          ))}
          {order.note ? (
            <AppText variant="caption" tone="muted">
              ملاحظات: {order.note}
            </AppText>
          ) : null}
          <AppText variant="caption" tone="muted">
            {`الأصناف ${formatPrice(order.subtotal)} · التوصيل ${formatPrice(order.deliveryFee)}`}
          </AppText>
        </View>

        <View style={styles.card}>
          {payment ? (
            <View style={styles.row}>
              <AppText style={styles.infoEmoji}>💵</AppText>
              <View style={styles.grow}>
                <AppText variant="subtitle">{payment.title}</AppText>
                {payment.note ? (
                  <AppText variant="caption" tone="muted">
                    {payment.note}
                  </AppText>
                ) : null}
              </View>
            </View>
          ) : null}
          <View style={styles.row}>
            <AppText style={styles.infoEmoji}>📍</AppText>
            <View style={styles.grow}>
              <AppText variant="subtitle">{order.address.label}</AppText>
              <AppText variant="caption" tone="muted">
                {order.address.street}
                {order.address.landmark ? ` · ${order.address.landmark}` : ""}
              </AppText>
            </View>
          </View>
        </View>

        {SUPPORT_WHATSAPP && (order.status === "confirmed" || order.status === "with_driver") ? (
          <Pressable
            accessibilityRole="link"
            onPress={() => void Linking.openURL(supportLink(order))}
            style={({ pressed }) => [styles.card, styles.row, pressed && styles.pressed]}>
            <AppText style={styles.infoEmoji}>💬</AppText>
            <View style={styles.grow}>
              <AppText variant="subtitle">محتاج تغير حاجة في الطلب؟</AppText>
              <AppText variant="caption" tone="muted">
                كلمنا واتساب وهنساعدك
              </AppText>
            </View>
            <Ionicons name="chevron-back" size={18} color={colors.faint} />
          </Pressable>
        ) : null}

        {canCustomerCancel(order.status) ? (
          <View style={styles.cancel}>
            <Button kind="danger" label="إلغاء الطلب" loading={cancelling} onPress={onCancel} />
            <AppText variant="caption" tone="muted" style={styles.centerText}>
              تقدر تلغي لحد ما المحل يأكد
            </AppText>
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: space.xxl },
  hero: {
    alignItems: "center",
    gap: space.xs,
    paddingHorizontal: space.xl,
    paddingTop: space.sm,
    paddingBottom: space.xl,
    borderBottomLeftRadius: radius.xl + 2,
    borderBottomRightRadius: radius.xl + 2,
  },
  heroBadge: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.85)",
  },
  heroEmoji: { fontSize: 44, lineHeight: 62 },
  heroNote: { opacity: 0.9, textAlign: "center" },
  body: { padding: space.lg, gap: space.md },
  card: { gap: space.sm, padding: space.lg, ...card },
  center: { alignItems: "center" },
  centerText: { textAlign: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: space.md },
  grow: { flex: 1 },
  itemRow: { flexDirection: "row", alignItems: "flex-start", gap: space.sm },
  qty: {
    minWidth: 32,
    paddingHorizontal: space.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
  },
  qtyLabel: { fontFamily: fonts.bold, color: colors.primaryInk },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarEmoji: { fontSize: 20, lineHeight: 28 },
  callButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.success,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.85 },
  infoEmoji: { fontSize: 20, lineHeight: 28 },
  cancel: { gap: space.xs, marginTop: space.sm },
});
