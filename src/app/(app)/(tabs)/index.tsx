import Ionicons from "@expo/vector-icons/Ionicons";
import { useQuery } from "convex/react";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { isShopOpen } from "@/convex/lib/hours";
import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { CART_BAR_SPACE, CartBar } from "@/components/cart-bar";
import { Chip } from "@/components/chip";
import { AddressLine } from "@/components/home/address-line";
import { LiveOrderBanner } from "@/components/home/live-order-banner";
import { OrderAgainStrip } from "@/components/home/order-again-strip";
import { ShopCard } from "@/components/shop-card";
import { Skeleton } from "@/components/skeleton";
import { openFirst } from "@/lib/search";
import { useNow } from "@/lib/use-now";
import { colors, radius, space } from "@/theme";

type Shop = Doc<"shops">;

const sorts = [
  { key: "fastest", label: "الأسرع", compare: (a: Shop, b: Shop) => a.prepMinutes - b.prepMinutes },
  { key: "topRated", label: "الأعلى تقييماً", compare: (a: Shop, b: Shop) => b.rating - a.rating },
  // Every shop has the same delivery fee, so the cheapest to order from is the lowest minimum order.
  { key: "cheapest", label: "توصيل أقل", compare: (a: Shop, b: Shop) => a.minOrder - b.minOrder },
] as const;

type SortKey = (typeof sorts)[number]["key"];

export default function Home() {
  const now = useNow();
  const categories = useQuery(api.catalog.categories);
  const shops = useQuery(api.catalog.shops, {});
  const [openOnly, setOpenOnly] = useState(false);
  const [sort, setSort] = useState<SortKey | null>(null);

  const visibleShops = useMemo(() => {
    const filtered = (shops ?? []).filter((s) => !openOnly || isShopOpen(s, now));
    const compare = sorts.find((s) => s.key === sort)?.compare;
    return openFirst(compare ? filtered.sort(compare) : filtered, now);
  }, [shops, openOnly, sort, now]);

  if (shops === undefined || categories === undefined) return <HomeSkeleton />;

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <FlatList
        data={visibleShops}
        keyExtractor={(shop) => shop._id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <ShopCard shop={item} now={now} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <AddressLine />
            <LiveOrderBanner />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="دور على أكلة أو محل"
              onPress={() => router.navigate({ pathname: "/search", params: { focus: String(Date.now()) } })}
              style={({ pressed }) => [styles.search, pressed && styles.pressed]}>
              <Ionicons name="search" size={18} color={colors.muted} />
              <AppText tone="muted">دور على أكلة أو محل</AppText>
            </Pressable>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.circles}
              style={styles.bleed}>
              {categories.map((c) => (
                <Pressable
                  key={c._id}
                  accessibilityRole="link"
                  onPress={() => router.push({ pathname: "/category/[id]", params: { id: c._id } })}
                  style={({ pressed }) => [styles.category, pressed && styles.pressed]}>
                  <View style={[styles.circle, { backgroundColor: c.tint }]}>
                    <AppText style={styles.circleEmoji}>{c.emoji}</AppText>
                  </View>
                  <AppText variant="caption" numberOfLines={1}>
                    {c.name}
                  </AppText>
                </Pressable>
              ))}
            </ScrollView>
            <OrderAgainStrip />
            <AppText variant="title">كل المحلات</AppText>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chips}
              style={styles.bleed}>
              <Chip label="مفتوح دلوقتي" selected={openOnly} onPress={() => setOpenOnly(!openOnly)} />
              {sorts.map(({ key, label }) => (
                <Chip key={key} label={label} selected={sort === key} onPress={() => setSort(sort === key ? null : key)} />
              ))}
            </ScrollView>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <AppText style={styles.emptyEmoji}>🌙</AppText>
            <AppText tone="muted">{openOnly ? "مفيش محلات مفتوحة دلوقتي" : "مفيش محلات لسه"}</AppText>
            {openOnly ? <Button kind="secondary" label="اعرض كل المحلات" onPress={() => setOpenOnly(false)} /> : null}
          </View>
        }
      />
      <CartBar />
    </SafeAreaView>
  );
}

function HomeSkeleton() {
  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <View style={[styles.list, styles.header]} accessibilityLabel="بيحمل" aria-busy>
        <Skeleton width={160} height={20} />
        <Skeleton height={48} radius={radius.md} />
        <View style={styles.circles}>
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} width={64} height={64} radius={32} />
          ))}
        </View>
        <Skeleton width={120} height={24} />
        {[0, 1].map((i) => (
          <Skeleton key={i} height={210} radius={radius.lg} />
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { padding: space.lg, paddingBottom: CART_BAR_SPACE, gap: space.lg },
  header: { gap: space.lg },
  pressed: { opacity: 0.85 },
  search: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  bleed: { marginHorizontal: -space.lg },
  circles: { flexDirection: "row", gap: space.md, paddingHorizontal: space.lg },
  category: { width: 72, alignItems: "center", gap: space.xs },
  circle: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center" },
  circleEmoji: { fontSize: 30, lineHeight: 42 },
  chips: { gap: space.sm, paddingHorizontal: space.lg },
  empty: { alignItems: "center", gap: space.sm, paddingVertical: space.xl },
  emptyEmoji: { fontSize: 40, lineHeight: 56 },
});
