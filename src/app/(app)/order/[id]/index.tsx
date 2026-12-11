import Ionicons from "@expo/vector-icons/Ionicons";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { Stack, useIsFocused, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/convex/_generated/api";
import { extraShopsCharge } from "@/convex/lib/delivery";
import { itemsByShop, shopNames, type Order } from "@/convex/lib/orders";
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

function heroNote(order: Order, now: number) {
  const names = shopNames(order.shops);
  switch (order.status) {
    case "created":
      return "في العادة بياخد دقيقتين";
    case "delivered": {
      const at = order.history.findLast((h) => h.status === "delivered")?.at;
      return at === undefined ? names : `${timeFormat(at)} · ${names}`;
    }
    case "cancelled":
      return "مفيش أي مبلغ عليك";
    case "confirmed":
    case "with_driver": {
      const arrival = expectedArrival(order);
      return arrival === null ? names : `${arrivalLabel(arrival, now)} · ${names}`;
    }
    case "returned":
      return names;
    default: {
      const _exhaustive: never = order.status;
      return _exhaustive;
    }
  }
}

function supportLink(order: Order) {
  return `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(`طلب ${orderCode(order._id)} من ${shopNames(order.shops)}`)}`;
}

function paymentLine(order: Order) {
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
    return <SignedOut icon="receipt" title="سجل الدخول عشان تشوف طلبك" message="الطلب محفوظ في حسابك، سجل بنفس الرقم." />;
  }
  if (order === undefined) return <ActivityIndicator style={styles.loading} color={colors.primary} />;
  if (order === null) return <Unavailable message="الطلب ده مش موجود" />;

  const look = statusLook[order.status];
  const driver = order.status === "with_driver" ? order.driver : undefined;
  const reordering = pendingId === order._id;
  const payment = paymentLine(order);
  const rated = order.shops.every((s) => s.rating !== undefined);

  async function onCancel() {
    if (!order) return;
    const sure = await confirm({
      title: "تلغي الطلب؟",
      message: `هنلغي طلبك من ${shopNames(order.shops)}.`,
      confirmLabel: "إلغاء الطلب",
    });
    if (!sure) return;
    setCancelling(true);
    try {
      await cancel({ orderId: order._id });
      showToast({ message: "اتلغى طلبك", icon: "close-circle" });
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
          <Ionicons name={look.icon} size={44} color={look.color} />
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
              <AppText variant="subtitle">{rated ? "تقييمك للطلب" : "إيه رأيك في الطلب؟"}</AppText>
              {order.shops.map((shop) => (
                <View key={shop.shopId} style={styles.center}>
                  {order.shops.length > 1 ? (
                    <AppText variant="caption" tone="muted">
                      {shop.name}
                    </AppText>
                  ) : null}
                  <StarRating orderId={order._id} shopId={shop.shopId} rating={shop.rating} />
                </View>
              ))}
            </View>
            <Button label="اطلب نفس الطلب تاني" loading={reordering} onPress={() => void orderAgain(order._id)} />
          </>
        ) : null}

        {order.status === "cancelled" || order.status === "returned" ? (
          <Button
            kind="secondary"
            label={order.shops.length === 1 ? `اطلب من ${order.shops[0].name} تاني` : "اطلب نفس الطلب تاني"}
            loading={reordering}
            onPress={() => void orderAgain(order._id)}
          />
        ) : null}

        {driver ? (
          <View style={[styles.card, styles.row]}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={22} color={colors.primary} />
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
          {order.shops.length > 1 ? (
            <View style={styles.row}>
              <AppText variant="subtitle" style={styles.grow}>
                طلبك
              </AppText>
              <AppText variant="subtitle" tone="primary">
                {formatPrice(order.total)}
              </AppText>
            </View>
          ) : null}
          {itemsByShop(order).map(({ shop, items }) => (
            <View key={shop.shopId} style={styles.shopItems}>
              <View style={styles.row}>
                <AppText variant="subtitle" tone={order.shops.length > 1 ? "muted" : undefined} style={styles.grow}>
                  {shop.name}
                </AppText>
                {order.shops.length === 1 ? (
                  <AppText variant="subtitle" tone="primary">
                    {formatPrice(order.total)}
                  </AppText>
                ) : null}
              </View>
              {items.map((item, index) => (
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
            </View>
          ))}
          {order.removedShops.map((shop) => (
            <View key={shop.shopId} style={styles.row}>
              <Ionicons name="remove-circle" size={18} color={colors.muted} />
              <AppText variant="caption" tone="muted" style={styles.grow}>
                <AppText variant="caption" tone="muted" style={styles.struck}>
                  {shop.name}
                </AppText>
                {" · المحل مقدرش يجهز طلبك، شلناه من الطلب والحساب"}
              </AppText>
            </View>
          ))}
          {order.note ? (
            <AppText variant="caption" tone="muted">
              ملاحظات: {order.note}
            </AppText>
          ) : null}
          <AppText variant="caption" tone="muted">
            {[
              `الأصناف ${formatPrice(order.subtotal)}`,
              `التوصيل ${formatPrice(order.deliveryFee)}`,
              ...(order.shops.length > 1
                ? [`المحلات الزيادة ${formatPrice(extraShopsCharge(order.extraShopFee, order.shops.length))}`]
                : []),
            ].join(" · ")}
          </AppText>
        </View>

        <View style={styles.card}>
          {payment ? (
            <View style={styles.row}>
              <Ionicons name="cash" size={20} color={colors.primary} />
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
            <Ionicons name="location" size={20} color={colors.primary} />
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
            <Ionicons name="logo-whatsapp" size={20} color={colors.primary} />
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
              تقدر تلغي لحد ما الطلب يتأكد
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
  heroNote: { opacity: 0.9, textAlign: "center" },
  body: { padding: space.lg, gap: space.md },
  card: { gap: space.sm, padding: space.lg, ...card },
  center: { alignItems: "center" },
  centerText: { textAlign: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: space.md },
  grow: { flex: 1 },
  shopItems: { gap: space.sm },
  struck: { textDecorationLine: "line-through" },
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
  callButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.success,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.85 },
  cancel: { gap: space.xs, marginTop: space.sm },
});
