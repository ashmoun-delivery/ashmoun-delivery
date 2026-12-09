import { useQuery } from "convex/react";
import { Link } from "expo-router";
import { useMemo, useState } from "react";
import { ActivityIndicator, FlatList, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { CART_BAR_SPACE, CartBar } from "@/components/cart-bar";
import { Chip } from "@/components/chip";
import { AddressLine } from "@/components/home/address-line";
import { LiveOrderBanner } from "@/components/home/live-order-banner";
import { OrderAgainStrip } from "@/components/home/order-again-strip";
import { SearchBox } from "@/components/search-box";
import { ShopCard } from "@/components/shop-card";
import { openFirst, shopMatches } from "@/lib/search";
import { useNow } from "@/lib/use-now";
import { colors, space } from "@/theme";

export default function Home() {
  const now = useNow();
  const me = useQuery(api.users.me);
  const categories = useQuery(api.catalog.categories);
  const shops = useQuery(api.catalog.shops, {});
  const [categoryId, setCategoryId] = useState<Id<"categories"> | null>(null);
  const [search, setSearch] = useState("");

  const visibleShops = useMemo(
    () =>
      openFirst(
        (shops ?? []).filter((s) => (categoryId ? s.categoryId === categoryId : true) && shopMatches(s, search)),
        now,
      ),
    [shops, categoryId, search, now],
  );

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <FlatList
        data={visibleShops}
        keyExtractor={(shop) => shop._id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <ShopCard shop={item} now={now} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <View>
              <AppText variant="title">أهلاً {me?.name} 👋</AppText>
              <AddressLine />
            </View>
            <LiveOrderBanner />
            <SearchBox value={search} onChangeText={setSearch} placeholder="دور على مطعم أو محل" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              <Chip label="الكل" selected={categoryId === null} onPress={() => setCategoryId(null)} />
              {categories?.map((c) => (
                <Chip
                  key={c._id}
                  label={`${c.emoji} ${c.name}`}
                  selected={categoryId === c._id}
                  onPress={() => setCategoryId(c._id)}
                />
              ))}
            </ScrollView>
            <OrderAgainStrip />
            <View style={styles.sectionRow}>
              <AppText variant="subtitle">المحلات</AppText>
              <Link href="/search">
                <AppText variant="caption" tone="primaryInk">
                  كل الأقسام
                </AppText>
              </Link>
            </View>
          </View>
        }
        ListEmptyComponent={
          shops === undefined ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <View style={styles.empty}>
              <AppText style={styles.emptyEmoji}>🔍</AppText>
              <AppText tone="muted">مفيش محلات مطابقة</AppText>
              <Button
                kind="secondary"
                label="امسح البحث"
                onPress={() => {
                  setSearch("");
                  setCategoryId(null);
                }}
              />
            </View>
          )
        }
      />
      <CartBar />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { padding: space.lg, paddingBottom: CART_BAR_SPACE, gap: space.md },
  header: { gap: space.lg },
  chips: { gap: space.sm },
  empty: { alignItems: "center", gap: space.sm, paddingVertical: space.xl },
  emptyEmoji: { fontSize: 40, lineHeight: 56 },
  sectionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
});
