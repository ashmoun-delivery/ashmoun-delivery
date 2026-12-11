import Ionicons from "@expo/vector-icons/Ionicons";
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
import { PriceSummary } from "@/components/price-summary";
import { cartProblem, cartShops, useCart, useCartQuote, type CartShop } from "@/lib/cart";
import { useToastClearance } from "@/lib/toast";
import { useNow } from "@/lib/use-now";
import { colors, fonts, formatPrice, space } from "@/theme";

const UPSELL_COUNT = 6;

export default function Cart() {
  const lines = useCart((s) => s.lines);
  const quote = useCartQuote();
  const now = useNow();
  const [footerHeight, setFooterHeight] = useState(0);
  const [inCartOnOpen] = useState(() => new Set(lines.map((l) => l.productId)));
  const lastShop = lines.at(-1)?.shop;
  useToastClearance(lastShop ? footerHeight : 0);

  if (!lastShop) {
    return (
      <View style={styles.empty}>
        <Stack.Screen options={{ title: "السلة" }} />
        <View style={styles.emptyCircle}>
          <Ionicons name="cart" size={56} color={colors.primary} />
        </View>
        <AppText variant="title">السلة فاضية</AppText>
        <AppText tone="muted">اختار محل وضيف اللي نفسك فيه.</AppText>
        <Button kind="secondary" label="تصفح المحلات" style={styles.emptyButton} onPress={() => router.dismissTo("/")} />
      </View>
    );
  }

  const priced = quote?.kind === "ok" ? quote : undefined;
  const problem = cartProblem(quote, now);

  return (
    <SafeAreaView style={styles.screen} edges={["bottom"]}>
      <Stack.Screen options={{ title: "السلة" }} />
      <ScrollView contentContainerStyle={styles.content}>
        {cartShops(lines).map((group) => (
          <ShopLines key={group.shop.id} {...group} unitPrices={priced?.unitPrices} />
        ))}
        <Upsell shop={lastShop} now={now} inCartOnOpen={inCartOnOpen} />
        <PriceSummary
          subtotal={priced?.subtotal}
          deliveryFee={priced?.deliveryFee}
          extraShops={priced ? { count: priced.shops.length - 1, fee: priced.extraShopsFee } : undefined}
        />
      </ScrollView>
      <View style={styles.footer} onLayout={(e) => setFooterHeight(e.nativeEvent.layout.height)}>
        {problem ? <AppText tone="danger">{problem}</AppText> : null}
        <Button
          label={priced ? `إتمام الطلب · ${formatPrice(priced.total)}` : "إتمام الطلب"}
          disabled={!priced || problem !== null}
          onPress={() => router.push("/checkout")}
        />
      </View>
    </SafeAreaView>
  );
}

type ShopGroup = ReturnType<typeof cartShops>[number];

function ShopLines({ shop, lines, unitPrices }: ShopGroup & { unitPrices: number[] | undefined }) {
  const setQuantity = useCart((s) => s.setQuantity);
  const menu = useQuery(api.catalog.shop, { shopId: shop.id });
  const photos = new Map(menu?.sections.flatMap((s) => s.products).map((p) => [p._id, p.imageUrl]));
  const openShop = () => router.dismissTo({ pathname: "/shop/[id]", params: { id: shop.id } });

  return (
    <View>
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
      {lines.map(({ line, quoteIndex }, index) => (
        <View key={line.key} style={[styles.line, index > 0 && styles.lineDivider]}>
          <PhotoBox imageUrl={photos.get(line.productId)} size={64} />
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
              {formatPrice((unitPrices?.[quoteIndex] ?? line.unitPrice) * line.quantity)}
            </AppText>
          </View>
          <Counter value={line.quantity} max={MAX_QUANTITY} removable onChange={(next) => setQuantity(line.key, next)} />
        </View>
      ))}
    </View>
  );
}

function Upsell({ shop, now, inCartOnOpen }: { shop: CartShop; now: number; inCartOnOpen: Set<string> }) {
  const menu = useQuery(api.catalog.shop, { shopId: shop.id });
  const upsell = (menu?.sections.flatMap((s) => s.products) ?? [])
    .filter((p) => p.available && !inCartOnOpen.has(p._id))
    .sort((a, b) => Number(a.optionGroups.length > 0) - Number(b.optionGroups.length > 0))
    .slice(0, UPSELL_COUNT);
  if (!menu || upsell.length === 0) return null;

  return (
    <View style={styles.upsell}>
      <AppText variant="title">ضيف مع طلبك</AppText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.upsellRow}>
        {upsell.map((product) => (
          <DishCard key={product._id} product={product} shop={menu.shop} now={now} subtitle="" style={styles.upsellCard} />
        ))}
      </ScrollView>
    </View>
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
  emptyButton: { alignSelf: "stretch", marginTop: space.md },
  shopRow: { flexDirection: "row", alignItems: "center", gap: space.sm },
  shopName: { flex: 1 },
  link: { minHeight: 44, justifyContent: "center" },
  pressed: { opacity: 0.6 },
  bold: { fontFamily: fonts.bold },
  line: { flexDirection: "row", alignItems: "center", gap: space.md, paddingVertical: space.md },
  lineDivider: { borderTopWidth: 1, borderTopColor: colors.border },
  lineBody: { flex: 1, gap: 2 },
  upsell: { gap: space.md },
  bleed: { marginHorizontal: -space.lg },
  upsellRow: { gap: space.md, paddingHorizontal: space.lg },
  upsellCard: { width: 150 },
  footer: { padding: space.lg, gap: space.sm, borderTopWidth: 1, borderTopColor: colors.border },
});
