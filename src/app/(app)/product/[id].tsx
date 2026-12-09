import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { todayHoursLabel } from "@/components/shop-status";
import { StepButton } from "@/components/step-button";
import { Unavailable } from "@/components/unavailable";
import { api } from "@/convex/_generated/api";
import { isShopOpen } from "@/convex/lib/hours";
import { MAX_QUANTITY, priceLine } from "@/convex/lib/pricing";
import { useCart } from "@/lib/cart";
import { useNow } from "@/lib/use-now";
import Ionicons from "@expo/vector-icons/Ionicons";
import { colors, fonts, formatPrice, radius, space } from "@/theme";
import { useQuery } from "convex/react";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, Image, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Selected = Record<string, string[]>;

export default function Product() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useQuery(api.catalog.product, { productId: id });
  const [selected, setSelected] = useState<Selected>({});
  const [quantity, setQuantity] = useState(1);
  const now = useNow();
  const narrow = useWindowDimensions().width < 360;
  const insets = useSafeAreaInsets();
  // Match the tab bar: keep a comfortable gap even when the device reports no
  // bottom inset (Android with on-screen buttons hidden, or the web preview).
  const bottomInset = insets.bottom > 0 ? insets.bottom : 20;
  // Same bottom spacing as the tab bar, so the footer buttons sit identically.
  const footerPaddingBottom = bottomInset + space.lg;

  if (data === undefined) return <ActivityIndicator style={styles.loading} color={colors.primary} />;
  if (data === null || !data.product.available) return <Unavailable message="هذا المنتج غير متاح حاليًا" />;

  const { product, shop } = data;
  // Keep only keys that still exist, so an option removed while the sheet is open can't block pricing.
  const selections = product.optionGroups.map((group) => ({
    groupKey: group.key,
    optionKeys: (selected[group.key] ?? []).filter((key) => group.options.some((o) => o.key === key)),
  }));
  const priced = priceLine(product, selections);
  const shopOpen = isShopOpen(shop, now);

  function toggle(group: (typeof product.optionGroups)[number], optionKey: string) {
    setSelected((current) => {
      const keys = current[group.key] ?? [];
      if (group.max === 1) {
        const clearing = group.min === 0 && keys.includes(optionKey);
        return { ...current, [group.key]: clearing ? [] : [optionKey] };
      }
      if (keys.includes(optionKey)) return { ...current, [group.key]: keys.filter((k) => k !== optionKey) };
      if (keys.length >= group.max) return current;
      return { ...current, [group.key]: [...keys, optionKey] };
    });
  }

  function addToCart() {
    if (priced.kind !== "ok") return;
    if (!shopOpen) {
      Alert.alert(
        "المحل مغلق",
        shop.paused
          ? "المحل متوقف عن استقبال الطلبات مؤقتًا"
          : "المحل مغلق حاليًا، لا يمكن إضافة أصناف إلى السلة",
      );
      return;
    }
    useCart.getState().add(
      { id: shop._id, name: shop.name },
      {
        productId: product._id,
        name: product.name,
        emoji: product.emoji,
        optionsLabel: priced.optionsLabel,
        selections: selections.filter((s) => s.optionKeys.length > 0),
        unitPrice: priced.unitPrice,
        quantity,
      },
    );
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: "/shop/[slug]", params: { slug: shop.slug ?? shop._id } });
  }

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.content, Platform.OS === "web" && styles.contentWeb]}>
        <View style={styles.hero}>
          {product.imageUrl ? (
            <Image source={{ uri: product.imageUrl }} style={styles.heroBg} resizeMode="cover" />
          ) : (
            <View style={[styles.heroBg, styles.heroFallback, { backgroundColor: shop.tint }]}>
              <AppText style={styles.heroEmoji}>{product.emoji}</AppText>
            </View>
          )}
          <View style={[styles.backBar, { top: insets.top + space.md }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="العودة"
              style={styles.backButton}
              onPress={() => router.back()}>
              <Ionicons name="chevron-forward" size={22} color={colors.ink} />
            </Pressable>
          </View>
          <View style={styles.heroNameBar}>
            <AppText variant="display" style={styles.heroName}>{product.name}</AppText>
          </View>
        </View>
        <View style={styles.body}>
          <View style={styles.header}>
            {product.description ? <AppText tone="muted">{product.description}</AppText> : null}
          </View>

 {product.optionGroups.map((group) => (
            <View key={group.key} style={styles.group}>
              <AppText variant="subtitle">{group.name}</AppText>
              <View style={styles.optionsRow}>
                {group.options.map((option) => {
                  const isOn = (selected[group.key] ?? []).includes(option.key);
                  return (
                    <Pressable
                      key={option.key}
                      accessibilityRole={group.max === 1 ? "radio" : "checkbox"}
                      accessibilityState={{ checked: isOn }}
                      onPress={() => toggle(group, option.key)}
                      style={[styles.option, isOn && styles.optionOn]}>
                      <View style={[styles.mark, group.max === 1 && styles.markRound, isOn && styles.markOn]} />
                      <View style={styles.optionText}>
                        <AppText style={styles.optionName}>{option.name}</AppText>
                         <AppText variant="caption" tone="muted" style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.ink }}>
                           {formatPrice(product.price + option.priceDelta)}
                         </AppText>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}

        </View>
      </ScrollView>
      {shopOpen ? (
        <View
          style={[
            styles.footer,
            Platform.OS === "web" && styles.footerWeb,
            narrow && styles.footerNarrow,
            { paddingBottom: footerPaddingBottom },
          ]}>
          <View style={[styles.stepper, narrow && styles.stepperNarrow]}>
            <StepButton
              icon="remove"
              label="تقليل الكمية"
               disabled={quantity <= 1}
               onPress={() => setQuantity((q) => Math.max(1, q - 1))}
            />
            <View style={styles.qtyWindow}>
              <Animated.Text
                key={quantity}
                entering={FadeIn.duration(140)}
                exiting={FadeOut.duration(140)}
                style={styles.qtyText}
                accessibilityLabel={`الكمية ${quantity}`}>
                {quantity}
              </Animated.Text>
            </View>
            <StepButton
              icon="add"
              label="زيادة الكمية"
               disabled={quantity >= MAX_QUANTITY}
               onPress={() => setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))}
            />
          </View>
          <Button
            style={styles.addButton}
            disabled={priced.kind !== "ok"}
            label={
              priced.kind === "ok"
                ? (() => {
                    const total = priced.unitPrice * quantity;
                    const totalStr = Number.isInteger(total) ? String(total) : total.toString();
                    return `${narrow ? "أضف" : "أضف"} ( ${totalStr} ج )`;
                  })()
                : "اختر المطلوب"
            }
            onPress={addToCart}
          />
        </View>
      ) : (
        <View
          style={[
            styles.footer,
            Platform.OS === "web" && styles.footerWeb,
            { paddingBottom: footerPaddingBottom },
          ]}>
          <View style={styles.closedNotice}>
            <AppText variant="caption" tone="warningInk" style={{ fontSize: 14 }}>
              {shop.paused ? "المحل متوقف عن استقبال الطلبات مؤقتًا" : "المحل مغلق حاليًا"}
            </AppText>
            {!shop.paused && (
              <AppText variant="caption" tone="warningInk" style={{ fontSize: 14 }}>
                مواعيد اليوم {todayHoursLabel(shop, now)}
              </AppText>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: space.xxl },
  screen: { flex: 1 },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  footerWeb: { paddingTop: space.sm, paddingBottom: space.sm },
  addButton: { flex: 1 },
  footerNarrow: { gap: space.sm, paddingHorizontal: space.lg },
  stepperNarrow: { gap: space.sm },
  closedNotice: {
    flex: 1,
    minHeight: 52,
    justifyContent: "center",
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    backgroundColor: colors.warningSoft,
  },
  closedTitle: { marginBottom: 1 },
  content: { gap: space.xl },
  contentWeb: { gap: space.lg },
  hero: {
    position: "relative",
    width: "100%",
    height: 300,
    backgroundColor: colors.surface,
  },
  heroBg: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    width: "100%",
    height: 300,
  },
  heroFallback: { alignItems: "center", justifyContent: "center" },
  heroEmoji: { fontSize: 120, lineHeight: 140 },
  heroNameBar: {
    position: "absolute",
    right: space.xl,
    bottom: -space.xxl - space.xs,
  },
  heroName: {
    color: "rgb(31, 26, 23)",
    textAlign: "right",
    fontSize: 20,
    lineHeight: 24,
  },
  body: { padding: space.xl, gap: space.xl },
  backBar: {
    position: "absolute",
    right: space.lg,
    zIndex: 10,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  header: { gap: space.sm, alignItems: "flex-start" },
  group: { gap: space.sm },
   optionsRow: { flexDirection: "column", gap: space.sm },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  optionOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  optionText: { gap: 0 },
  optionName: { flex: 0, fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  mark: { width: 20, height: 20, borderRadius: 6, borderWidth: 2, borderColor: colors.faint },
  markRound: { borderRadius: 10 },
  markOn: { borderColor: colors.primary, backgroundColor: colors.primary },
   qtyWindow: {
    width: 36,
    height: 32,
    overflow: "hidden",
    position: "relative",
    justifyContent: "center",
    alignItems: "center",
   },
   qtyText: {
     position: "absolute",
     top: 0,
     right: 0,
     bottom: 0,
     left: 0,
     fontFamily: fonts.bold,
     fontSize: 18,
     lineHeight: 32,
     textAlign: "center",
     textAlignVertical: "center",
     color: colors.ink,
     fontVariant: ["tabular-nums"],
   },
   stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: space.sm,
    paddingVertical: 4,
  },
});
