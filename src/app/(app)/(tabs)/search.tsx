import Ionicons from "@expo/vector-icons/Ionicons";
import { useQuery } from "convex/react";
import { router, useLocalSearchParams, useNavigation } from "expo-router";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { FlatList, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { CART_BAR_SPACE, CartBar } from "@/components/cart-bar";
import { DishCard, pairs } from "@/components/dish-card";
import { PhotoBox } from "@/components/photo-box";
import { SearchBox } from "@/components/search-box";
import { ShopStatusPill } from "@/components/shop-status";
import { Skeleton } from "@/components/skeleton";
import { openFirst, shopMatches } from "@/lib/search";
import { useEtaMinutes } from "@/lib/eta";
import { useNow } from "@/lib/use-now";
import { colors, radius, space } from "@/theme";

const MAX_DISHES = 30;

export default function Search() {
  const [query, setQuery] = useState("");
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const navigation = useNavigation();
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const shops = useQuery(api.catalog.shops, {});
  const dishes = useQuery(api.catalog.dishes);

  useEffect(() => {
    if (focus) input.current?.focus();
  }, [focus]);

  useEffect(
    () =>
      navigation.addListener("blur", () => {
        const tabs = navigation.getState();
        if (tabs && tabs.routes[tabs.index]?.name !== "search") setQuery("");
      }),
    [navigation],
  );

  return (
    <View style={styles.screen}>
      <View style={styles.searchRow}>
        <SearchBox ref={input} value={query} onChangeText={setQuery} placeholder="دور على أكلة أو محل" />
      </View>
      {query.trim() !== "" ? <Results query={query} onClear={() => setQuery("")} shops={shops} dishes={dishes} /> : <CategoryGrid />}
      <CartBar />
    </View>
  );
}

type ResultsProps = {
  query: string;
  onClear: () => void;
  shops: Doc<"shops">[] | undefined;
  dishes: Doc<"products">[] | undefined;
};

function Results({ query, onClear, shops, dishes }: ResultsProps) {
  const now = useNow();

  if (shops === undefined || dishes === undefined) {
    return (
      <View style={styles.list}>
        <Skeleton height={64} radius={radius.lg} />
        <View style={styles.row}>
          <Skeleton width="48%" height={180} radius={radius.lg} />
          <Skeleton width="48%" height={180} radius={radius.lg} />
        </View>
      </View>
    );
  }

  const shopResults = openFirst(
    shops.filter((s) => shopMatches(s, query)),
    now,
  );
  const shopsById = new Map(shops.map((shop) => [shop._id, shop]));
  const dishResults = dishes
    .filter((product) => shopMatches(product, query))
    .sort((a, b) => Number(b.available) - Number(a.available))
    .flatMap((product) => {
      const shop = shopsById.get(product.shopId);
      return shop ? [{ product, shop }] : [];
    })
    .slice(0, MAX_DISHES);

  if (shopResults.length === 0 && dishResults.length === 0) {
    return (
      <View style={styles.empty}>
        <AppText style={styles.emptyEmoji}>🔍</AppText>
        <AppText tone="muted">{`مفيش نتايج لـ "${query.trim()}"`}</AppText>
        <Button kind="secondary" label="امسح البحث" onPress={onClear} />
      </View>
    );
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={styles.list}>
      {shopResults.length > 0 ? (
        <View style={styles.section}>
          <AppText variant="caption" tone="mutedInk">
            محلات
          </AppText>
          {shopResults.map((shop) => (
            <ShopRow key={shop._id} shop={shop} now={now} />
          ))}
        </View>
      ) : null}
      {dishResults.length > 0 ? (
        <View style={styles.section}>
          <AppText variant="caption" tone="mutedInk">
            أطباق
          </AppText>
          {pairs(dishResults).map((pair) => (
            <View key={pair[0].product._id} style={styles.row}>
              {pair.map(({ product, shop }) => (
                <DishCard
                  key={product._id}
                  product={product}
                  shop={shop}
                  now={now}
                  subtitle={shop.name}
                  onOpen={() => router.push({ pathname: "/shop/[id]", params: { id: shop._id, dish: product._id } })}
                  style={styles.cell}
                />
              ))}
              {pair.length === 1 ? <View style={styles.cell} /> : null}
            </View>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

function ShopRow({ shop, now }: { shop: Doc<"shops">; now: number }) {
  const etaMinutes = useEtaMinutes(shop.prepMinutes);
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push({ pathname: "/shop/[id]", params: { id: shop._id } })}
      style={({ pressed }) => [styles.shopRow, pressed && styles.pressed]}>
      <PhotoBox imageUrl={shop.imageUrl} emoji={shop.emoji} tint={shop.tint} size={56} />
      <View style={styles.shopBody}>
        <AppText variant="subtitle" numberOfLines={1}>
          {shop.name}
        </AppText>
        <View style={styles.shopMeta}>
          <Ionicons name="star" size={12} color={colors.warning} />
          <AppText variant="caption" tone="muted">
            {etaMinutes === undefined ? shop.rating.toFixed(1) : `${shop.rating.toFixed(1)} · ${etaMinutes} د`}
          </AppText>
          <ShopStatusPill shop={shop} now={now} />
        </View>
      </View>
      <Ionicons name="chevron-back" size={18} color={colors.faint} />
    </Pressable>
  );
}

function CategoryGrid() {
  const categories = useQuery(api.catalog.categories);

  if (categories === undefined) {
    return (
      <View style={[styles.list, styles.skeletonGrid]}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} width="48%" height={96} radius={radius.lg} />
        ))}
      </View>
    );
  }

  return (
    <FlatList
      data={categories}
      numColumns={2}
      keyExtractor={(c) => c._id}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.list}
      columnWrapperStyle={styles.row}
      ListHeaderComponent={<AppText variant="title">الأقسام</AppText>}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push({ pathname: "/category/[id]", params: { id: item._id } })}
          style={({ pressed }) => [styles.tile, { backgroundColor: item.tint }, pressed && styles.pressed]}>
          <AppText variant="subtitle" style={styles.tileName}>
            {item.name}
          </AppText>
          <AppText style={styles.emoji}>{item.emoji}</AppText>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  searchRow: { paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: space.xs },
  list: { padding: space.lg, paddingBottom: CART_BAR_SPACE, gap: space.md },
  section: { gap: space.md },
  row: { flexDirection: "row", gap: space.md },
  cell: { flex: 1 },
  skeletonGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  tile: {
    flex: 1,
    minHeight: 96,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    borderRadius: radius.lg,
    padding: space.lg,
  },
  tileName: { flex: 1 },
  pressed: { opacity: 0.85 },
  emoji: { fontSize: 36, lineHeight: 50 },
  shopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    paddingBottom: space.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  shopBody: { flex: 1, gap: 2 },
  shopMeta: { flexDirection: "row", alignItems: "center", gap: 4, flexWrap: "wrap" },
  empty: { alignItems: "center", gap: space.sm, paddingVertical: space.xl },
  emptyEmoji: { fontSize: 40, lineHeight: 56 },
});
