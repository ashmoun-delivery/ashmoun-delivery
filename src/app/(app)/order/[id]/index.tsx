import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { ImageLightbox } from "@/components/image-lightbox";
import { OrderTimeline } from "@/components/order-status";
import { PriceSummary } from "@/components/price-summary";
import { ScreenHeader } from "@/components/screen-header";
import { Unavailable } from "@/components/unavailable";
import { api } from "@/convex/_generated/api";
import { canCustomerCancel, type OrderStatus } from "@/convex/lib/orderStatus";
import { confirm } from "@/lib/confirm";
import { errorMessage } from "@/lib/errors";
import { orderCode } from "@/lib/order-code";
import { colors, formatPrice, radius, space } from "@/theme";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useMutation, useQuery } from "convex/react";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Image, Linking, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const statusHints: Record<OrderStatus, { text: string; color: string }> = {
  created: { text: "بانتظار تأكيد الطلب", color: colors.warningInk },
  confirmed: { text: "يقوم المحل بتجهيز طلبك", color: colors.primaryInk },
  with_driver: { text: "المندوب في الطريق إليك", color: colors.primaryInk },
  delivered: { text: "تم التوصيل، بالهناء والشفاء", color: colors.successInk },
  returned: { text: "تم إرجاع الطلب", color: colors.dangerInk },
  cancelled: { text: "تم إلغاء الطلب", color: colors.mutedInk },
  claimed: { text: "تم ربط الطلب بحسابك", color: colors.infoInk },
};

export default function OrderTracking() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const order = useQuery(api.orders.get, { orderId: id });
  const cancel = useMutation(api.orders.cancel);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [imageOpen, setImageOpen] = useState(false);

  // Fetch product details for each item to show images/emojis
  const productIds = order?.items.map((item) => item.productId) ?? [];
  const products = useQuery(api.catalog.productsByIds, { ids: productIds }) ?? [];
  const productMap = new Map(products.map((p) => [p._id, p]));

  if (order === undefined) return <ActivityIndicator style={styles.loading} color={colors.primary} />;
  if (order === null) return <Unavailable message="هذا الطلب غير موجود" />;

  const isPickup = order.fulfillment === "pickup";
  const isSpecial = order.kind === "special";
  const hint = statusHints[order.status];
  const statusText = isPickup && order.status === "delivered" ? "تم استلام طلبك، بالهناء والشفاء" : hint.text;

  async function onCancel() {
    if (!order) return;
    const sure = await confirm({
      title: "إلغاء الطلب؟",
      message: `سيتم إلغاء الطلب ${orderCode(order._id)}.`,
      confirmLabel: "إلغاء الطلب",
    });
    if (!sure) return;
    setError(null);
    setCancelling(true);
    try {
      await cancel({ orderId: order._id });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setCancelling(false);
    }
  }

  return (
    <>
      <ScreenHeader title={`طلب ${orderCode(order._id)}`} showBack={true} backHref="/orders" />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: space.xxl + insets.bottom },
          Platform.OS === "web" && styles.contentWeb,
        ]}>
      <Stack.Screen options={{ title: `طلب ${orderCode(order._id)}` }} />
      <View style={styles.card}>
        <AppText variant="subtitle" style={{ color: hint.color }}>
          {statusText}
        </AppText>
        <OrderTimeline order={order} />
      </View>

      {!isPickup && order.driver && order.status === "with_driver" ? (
        <View style={styles.card}>
          <AppText variant="caption" tone="muted">
            المندوب
          </AppText>
          <View style={styles.row}>
            <AppText variant="subtitle">🛵 {order.driver.name}</AppText>
              <Button
                kind="secondary"
                label="اتصال"
                onPress={() =>
                  void Linking.openURL(`tel:${order.driver?.phone}`).catch(() =>
                    setError(`لا يدعم هذا الجهاز الاتصال، رقم المندوب ${order.driver?.phone}`),
                  )
                }
              />
          </View>
        </View>
      ) : null}

      <View style={styles.card}>
        <AppText variant="subtitle">{order.shopName}</AppText>
        {isSpecial ? (
          <>
            {order.description ? <AppText>{order.description}</AppText> : null}
            {order.imageUrl ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="عرض الصورة بالحجم الكامل"
                onPress={() => setImageOpen(true)}
                style={styles.attachmentWrap}>
                <Image source={{ uri: order.imageUrl }} style={styles.attachment} resizeMode="cover" />
                <View style={styles.attachmentHint}>
                  <AppText variant="caption" tone="onPrimary">
                    🔍 اضغط للتكبير
                  </AppText>
                </View>
              </Pressable>
            ) : null}
          </>
        ) : (
          order.items.map((item, index) => {
            const product = productMap.get(item.productId);
            return (
              <Pressable
                key={`${item.productId}-${index}`}
                style={styles.row}
                onPress={product ? () => router.push({ pathname: "/product/[id]", params: { id: product._id } }) : undefined}
                accessibilityRole={product ? "button" : undefined}
                accessibilityLabel={product ? `عرض تفاصيل ${product.name}` : undefined}>
                <View style={styles.itemBody}>
                  <View style={styles.itemTop}>
                    {product?.imageUrl ? (
                      <Image source={{ uri: product.imageUrl }} style={styles.itemImage} resizeMode="cover" />
                    ) : product?.emoji ? (
                      <AppText style={styles.itemEmoji}>{product.emoji}</AppText>
                    ) : null}
                    <View style={styles.itemText}>
                      <AppText>
                        {item.quantity} {product?.name ?? item.name}
                      </AppText>
                      {item.optionsLabel ? (
                        <AppText variant="caption" tone="muted">
                          {item.optionsLabel}
                        </AppText>
                      ) : null}
                    </View>
                  </View>
                </View>
                <AppText>{formatPrice(item.unitPrice * item.quantity)}</AppText>
                {product && <Ionicons name="chevron-forward" size={18} color={colors.faint} />}
              </Pressable>
            );
          })
        )}
      </View>

      {order.note ? (
        <View style={styles.card}>
          <AppText variant="caption" tone="muted">ملاحظات: {order.note}</AppText>
        </View>
      ) : null}

      {order.adminNote ? (
        <View style={styles.card}>
          <AppText variant="caption" tone="muted">
            {order.estimatedTime ? `الوقت التقريبي: ${order.estimatedTime} · ` : ""}ملاحظة المندوب: {order.adminNote}
          </AppText>
        </View>
      ) : null}

      <View style={styles.card}>
        {isPickup ? (
          <>
            <AppText variant="caption" tone="muted">🏪 استلام من الفرع</AppText>
            <AppText>{order.shopName}</AppText>
          </>
        ) : (
          <>
            <AppText variant="caption" tone="muted">
              التوصيل إلى {order.address?.zoneName}
            </AppText>
            <AppText>
              {order.address?.street}
              {order.address?.landmark ? ` · ${order.address.landmark}` : ""}
            </AppText>
          </>
        )}
        <AppText variant="caption" tone="muted">
          {order.payment === "cod"
            ? isPickup
              ? "💵 الدفع نقدًا عند الاستلام من الفرع"
              : "💵 الدفع نقدًا عند الاستلام"
            : order.payment === "vfcash"
            ? "💵 الدفع عبر Vodafone Cash"
            : "💵 الدفع عبر InstaPay"}
        </AppText>
      </View>

      {isSpecial ? null : (
        <PriceSummary subtotal={order.subtotal} deliveryFee={order.deliveryFee} pickup={isPickup} />
      )}

      {/* Guests have no account to attach a cancellation to; contact support instead. */}
      {order.userId && canCustomerCancel(order.status) ? (
        <Button kind="danger" label="إلغاء الطلب" loading={cancelling} onPress={onCancel} />
      ) : null}
      {error ? <AppText tone="danger">{error}</AppText> : null}
    </ScrollView>
    <ImageLightbox visible={imageOpen} uri={order.imageUrl} onClose={() => setImageOpen(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: space.xxl },
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl },
  contentWeb: { paddingBottom: space.lg },
  card: {
    gap: space.sm,
    padding: space.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: space.sm },
  itemBody: { flex: 1 },
  itemTop: { flexDirection: "row", alignItems: "center", gap: space.md },
  itemImage: { width: 48, height: 48, borderRadius: radius.sm },
  itemEmoji: { fontSize: 28 },
  itemText: { flex: 1 },
  attachmentWrap: {
    position: "relative",
    width: "100%",
    borderRadius: radius.md,
    overflow: "hidden",
  },
  attachment: {
    width: "100%",
    aspectRatio: 4 / 3,
    borderRadius: radius.md,
    backgroundColor: colors.border,
  },
  attachmentHint: {
    position: "absolute",
    bottom: space.sm,
    left: space.sm,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: "rgba(31, 26, 23, 0.72)",
  },
});