import Ionicons from "@expo/vector-icons/Ionicons";
import { useQuery } from "convex/react";
import { Link, router } from "expo-router";
import { useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { CART_BAR_SPACE, CartBar } from "@/components/cart-bar";
import { Chip } from "@/components/chip";
import { SearchBox } from "@/components/search-box";
import { ShopCard } from "@/components/shop-card";
import { openFirst, shopMatches } from "@/lib/search";
import { useNow } from "@/lib/use-now";
import { colors, formatPrice, radius, space } from "@/theme";

export default function Home() {
  const now = useNow();
  const me = useQuery(api.users.me);
  const addresses = useQuery(api.addresses.mine);
  const categories = useQuery(api.catalog.categories);
  const shops = useQuery(api.catalog.shops, {});
  const [categoryId, setCategoryId] = useState<Id<"categories"> | null>(null);
  const [search, setSearch] = useState("");
  const address = addresses?.find((a) => a.isDefault) ?? addresses?.[0];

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
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="غير عنوان التوصيل"
                onPress={() => router.navigate("/profile")}
                style={styles.addressPill}>
                <Ionicons name="location" size={16} color={colors.primary} />
                <AppText variant="caption" numberOfLines={1} style={styles.addressText}>
                  {address ? `${address.label} · ${address.zoneName}` : "..."}
                </AppText>
                {address ? (
                  <AppText variant="caption" tone={address.zoneActive ? "muted" : "danger"}>
                    {address.zoneActive ? `التوصيل ${formatPrice(address.deliveryFee)}` : "التوصيل متوقف هنا"}
                  </AppText>
                ) : null}
                <Ionicons name="chevron-back" size={14} color={colors.muted} />
              </Pressable>
            </View>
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
  addressPill: {
    marginTop: space.sm,
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    alignSelf: "flex-start",
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  addressText: { flexShrink: 1 },
  sectionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
});
