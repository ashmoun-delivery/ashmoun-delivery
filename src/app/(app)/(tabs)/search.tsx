import { useQuery } from "convex/react";
import { router } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";
import { api } from "@/convex/_generated/api";
import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { SearchBox } from "@/components/search-box";
import { ShopCard } from "@/components/shop-card";
import { Skeleton } from "@/components/skeleton";
import { openFirst, shopMatches } from "@/lib/search";
import { useNow } from "@/lib/use-now";
import { radius, space } from "@/theme";

export default function Search() {
  const [query, setQuery] = useState("");
  const searching = query.trim() !== "";

  return (
    <View style={styles.screen}>
      <View style={styles.searchRow}>
        <SearchBox value={query} onChangeText={setQuery} placeholder="دور على مطعم أو محل" />
      </View>
      {searching ? <ShopResults query={query} onClear={() => setQuery("")} /> : <CategoryGrid />}
    </View>
  );
}

function ShopResults({ query, onClear }: { query: string; onClear: () => void }) {
  const now = useNow();
  const shops = useQuery(api.catalog.shops, {});
  const results = openFirst((shops ?? []).filter((s) => shopMatches(s, query)), now);

  return (
    <FlatList
      data={results}
      keyExtractor={(shop) => shop._id}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.list}
      renderItem={({ item }) => <ShopCard shop={item} now={now} />}
      ListEmptyComponent={
        shops === undefined ? (
          <View style={styles.list}>
            <Skeleton height={90} radius={radius.lg} />
            <Skeleton height={90} radius={radius.lg} />
          </View>
        ) : (
          <View style={styles.empty}>
            <AppText style={styles.emptyEmoji}>🔍</AppText>
            <AppText tone="muted">مفيش محلات مطابقة</AppText>
            <Button kind="secondary" label="امسح البحث" onPress={onClear} />
          </View>
        )
      }
    />
  );
}

function CategoryGrid() {
  const categories = useQuery(api.catalog.categories);

  if (categories === undefined) {
    return (
      <View style={[styles.list, styles.skeletonGrid]}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} width="48%" height={120} radius={radius.lg} />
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
      ListHeaderComponent={<AppText variant="subtitle">الأقسام</AppText>}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push({ pathname: "/category/[id]", params: { id: item._id } })}
          style={({ pressed }) => [styles.tile, { backgroundColor: item.tint }, pressed && styles.pressed]}>
          <AppText style={styles.emoji}>{item.emoji}</AppText>
          <AppText variant="subtitle">{item.name}</AppText>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  searchRow: { paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: space.xs },
  list: { padding: space.lg, gap: space.md },
  row: { gap: space.md },
  skeletonGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  tile: { flex: 1, minHeight: 120, borderRadius: radius.lg, padding: space.lg, justifyContent: "space-between" },
  pressed: { opacity: 0.85 },
  emoji: { fontSize: 40, lineHeight: 56 },
  empty: { alignItems: "center", gap: space.sm, paddingVertical: space.xl },
  emptyEmoji: { fontSize: 40, lineHeight: 56 },
});
