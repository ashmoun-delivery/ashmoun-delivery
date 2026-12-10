import { useQuery } from "convex/react";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/convex/_generated/api";
import { MAX_QUANTITY } from "@/convex/lib/pricing";
import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { Counter } from "@/components/counter";
import { DishCard } from "@/components/dish-card";
import { DishNote } from "@/components/dish-note";
import { PhotoBox } from "@/components/photo-box";
import { cartProblem, useCart, useCartQuote } from "@/lib/cart";
import { useToastClearance } from "@/lib/toast";
import { useNow } from "@/lib/use-now";
import { card, colors, fonts, formatPrice, radius, space } from "@/theme";

const UPSELL_COUNT = 6;

export default function Cart() {
  const { shop, lines, setQuantity } = useCart();
  const quote = useCartQuote();
  const menu = useQuery(api.catalog.shop, shop ? { shopId: shop.id } : "skip");
  const now = useNow();
  const [footerHeight, setFooterHeight] = useState(0);
  const [inCartOnOpen] = useState(() => new Set(lines.map((l) => l.productId)));
  const empty = !shop || lines.length === 0;
  useToastClearance(empty ? 0 : footerHeight);

  if (empty) {
    return (
      <View style={styles.empty}>
        <Stack.Screen options={{ title: "السلة" }} />
        <View style={styles.emptyCircle}>
          <AppText style={styles.emptyEmoji}>🛒</AppText>
        </View>
        <AppText variant="title">السلة فاضية</AppText>
        <AppText tone="muted">اختار محل وضيف اللي نفسك فيه.</AppText>
        <Button kind="secondary" label="تصفح المحلات" style={styles.emptyButton} onPress={() => router.dismissTo("/")} />
      </View>
    );
  }

  const priced = quote?.kind === "ok" ? quote : undefined;
  const missing = priced ? Math.max(0, priced.minOrder - priced.subtotal) : 0;
  const problem = cartProblem(quote, now);
  const products = menu?.sections.flatMap((s) => s.products) ?? [];
  const photos = new Map(products.map((p) => [p._id, p.imageUrl]));
  const upsell = products
    .filter((p) => p.available && !inCartOnOpen.has(p._id))
    .sort((a, b) => Number(a.optionGroups.length > 0) - Number(b.optionGroups.length > 0))
    .slice(0, UPSELL_COUNT);
  const openShop = () => router.dismissTo({ pathname: "/shop/[id]", params: { id: shop.id } });

  return (
    <SafeAreaView style={styles.screen} edges={["bottom"]}>
      <Stack.Screen options={{ title: "السلة" }} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.shopRow}>
          <AppText variant="subtitle" tone="muted" numberOfLines={1} style={styles.shopName}>
            {shop.name}
          </AppText>
          <Pressable accessibilityRole="link" onPress={openShop} hitSlop={8} style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
            <AppText variant="caption" tone="primaryInk" style={styles.bold}>
              + ضيف أصناف
            </AppText>
          </Pressable>
        </View>

        {priced && missing > 0 ? (
          <View style={styles.minimum}>
            <View style={styles.minimumRow}>
              <AppText variant="subtitle" tone="warningInk" style={styles.minimumText}>
                فاضل {formatPrice(missing)} على أقل طلب
              </AppText>
              <AppText variant="caption" tone="warningInk" style={styles.numbers}>
                {priced.subtotal} / {priced.minOrder}
              </AppText>
            </View>
            <View
              style={styles.track}
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={priced.minOrder}
              aria-valuenow={priced.subtotal}>
              <View style={[styles.fill, { width: `${(priced.subtotal / priced.minOrder) * 100}%` }]} />
            </View>
          </View>
        ) : null}

        <View>
          {lines.map((line, index) => (
            <View key={line.key} style={[styles.line, index > 0 && styles.lineDivider]}>
              <PhotoBox imageUrl={photos.get(line.productId)} emoji={line.emoji} tint={colors.primarySoft} size={64} />
              <View style={styles.lineBody}>
                <AppText variant="subtitle" numberOfLines={2}>
                  {line.name}
                </AppText>
                {line.optionsLabel ? (
                  <AppText variant="caption" tone="muted">
                    {line.optionsLabel}
                  </AppText>
                ) : null}
                <DishNote note={line.note} />
                <AppText variant="caption" tone="primaryInk" style={styles.bold}>
                  {formatPrice((priced?.unitPrices[index] ?? line.unitPrice) * line.quantity)}
                </AppText>
              </View>
              <Counter
                value={line.quantity}
                max={MAX_QUANTITY}
                removable
                onChange={(next) => setQuantity(line.key, next)}
              />
            </View>
          ))}
        </View>

        {menu && upsell.length > 0 ? (
          <View style={styles.upsell}>
            <AppText variant="title">ضيف مع طلبك</AppText>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.bleed}
              contentContainerStyle={styles.upsellRow}>
              {upsell.map((product) => (
                <DishCard
                  key={product._id}
                  product={product}
                  shop={menu.shop}
                  now={now}
                  subtitle=""
                  style={styles.upsellCard}
                />
              ))}
            </ScrollView>
          </View>
        ) : null}

        <View style={styles.summary}>
          <AppText tone="muted">المجموع</AppText>
          <AppText variant="subtitle">{priced ? formatPrice(priced.subtotal) : "..."}</AppText>
        </View>
      </ScrollView>
      <View style={styles.footer} onLayout={(e) => setFooterHeight(e.nativeEvent.layout.height)}>
        {problem ? <AppText tone="danger">{problem}</AppText> : null}
        <Button
          label={
            missing > 0
              ? `ضيف ${formatPrice(missing)} كمان عشان تكمل`
              : priced
                ? `إتمام الطلب · ${formatPrice(priced.subtotal)}`
                : "إتمام الطلب"
          }
          disabled={!priced || missing > 0 || problem !== null}
          onPress={() => router.push("/checkout")}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: space.lg, gap: space.lg },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: space.sm, padding: space.xl },
  emptyCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: space.sm,
    backgroundColor: colors.primarySoft,
  },
  emptyEmoji: { fontSize: 56, lineHeight: 76 },
  emptyButton: { alignSelf: "stretch", marginTop: space.md },
  shopRow: { flexDirection: "row", alignItems: "center", gap: space.sm },
  shopName: { flex: 1 },
  link: { minHeight: 44, justifyContent: "center" },
  pressed: { opacity: 0.6 },
  bold: { fontFamily: fonts.bold },
  minimum: {
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.warningSoft,
  },
  minimumRow: { flexDirection: "row", alignItems: "center", gap: space.sm },
  minimumText: { flex: 1 },
  numbers: { fontVariant: ["tabular-nums"] },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.surface, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 4, backgroundColor: colors.warning },
  line: { flexDirection: "row", alignItems: "center", gap: space.md, paddingVertical: space.md },
  lineDivider: { borderTopWidth: 1, borderTopColor: colors.border },
  lineBody: { flex: 1, gap: 2 },
  upsell: { gap: space.md },
  bleed: { marginHorizontal: -space.lg },
  upsellRow: { gap: space.md, paddingHorizontal: space.lg },
  upsellCard: { width: 150 },
  summary: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: space.lg,
    ...card,
  },
  footer: { padding: space.lg, gap: space.sm, borderTopWidth: 1, borderTopColor: colors.border },
});
