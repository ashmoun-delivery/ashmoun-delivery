import Ionicons from "@expo/vector-icons/Ionicons";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState, type ComponentRef } from "react";
import { FlatList, Pressable, StyleSheet, View, type TextInput } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { priceLabel } from "@/components/dish-card";
import { PhotoBox } from "@/components/photo-box";
import { SearchBox } from "@/components/search-box";
import { Unavailable } from "@/components/unavailable";
import { shopMatches, textMatches } from "@/lib/search";
import { colors, radius, space } from "@/theme";

type Menu = NonNullable<FunctionReturnType<typeof api.catalog.shop>>;

export default function ShopSearch() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const menu = useQuery(api.catalog.shop, { shopId: id });
  const [query, setQuery] = useState("");
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const insets = useSafeAreaInsets();
  const backToMenu = (dish?: string) => router.dismissTo({ pathname: "/shop/[id]", params: { id, dish } });

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.searchRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="رجوع للمنيو"
          onPress={() => backToMenu()}
          style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
          <Ionicons name="chevron-forward" size={22} color={colors.ink} />
        </Pressable>
        <View style={styles.field}>
          <SearchBox
            ref={input}
            autoFocus
            value={query}
            onChangeText={setQuery}
            placeholder={menu ? `دور في منيو ${menu.shop.name}` : "دور في المنيو"}
          />
        </View>
      </View>
      {menu === null ? (
        <Unavailable message="المحل ده مش متاح دلوقتي" />
      ) : menu === undefined ? null : (
        <Results menu={menu} query={query} onClear={() => {
            setQuery("");
            input.current?.focus();
          }} onPick={backToMenu} />
      )}
    </View>
  );
}

type ResultsProps = { menu: Menu; query: string; onClear: () => void; onPick: (dish: string) => void };

function Results({ menu, query, onClear, onPick }: ResultsProps) {
  const insets = useSafeAreaInsets();

  if (query.trim() === "") {
    return (
      <AppText tone="muted" style={styles.hint}>
        اكتب اسم أكلة أو قسم
      </AppText>
    );
  }

  const matches = menu.sections
    .flatMap((section) =>
      section.products
        .filter((product) => textMatches(section.name, query) || shopMatches(product, query))
        .map((product) => ({
          product,
          caption: textMatches(`${product.name} ${section.name}`, query) ? section.name : product.description,
        })),
    )
    .sort((a, b) => Number(b.product.available) - Number(a.product.available));

  if (matches.length === 0) {
    return (
      <View style={styles.empty}>
        <Ionicons name="search" size={40} color={colors.muted} />
        <AppText tone="muted">{`مفيش أكلة اسمها "${query.trim()}" هنا`}</AppText>
        <Button kind="secondary" label="امسح البحث" onPress={onClear} />
      </View>
    );
  }

  return (
    <FlatList
      data={matches}
      keyExtractor={({ product }) => product._id}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + space.lg }]}
      renderItem={({ item }) => <DishRow {...item} onPress={() => onPick(item.product._id)} />}
    />
  );
}

function DishRow({ product, caption, onPress }: { product: Doc<"products">; caption: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <PhotoBox imageUrl={product.imageUrl} size={56} style={!product.available && styles.dimmed} />
      <View style={styles.rowBody}>
        <AppText variant="subtitle" numberOfLines={2} tone={product.available ? "ink" : "muted"}>
          {product.name}
        </AppText>
        <AppText variant="caption" tone="muted" numberOfLines={1}>
          {product.available ? caption : `خلص النهارده · ${caption}`}
        </AppText>
      </View>
      <AppText variant="subtitle" tone={product.available ? "primary" : "muted"}>
        {priceLabel(product)}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  searchRow: { flexDirection: "row", alignItems: "center", gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.md },
  close: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.border,
  },
  field: { flex: 1 },
  pressed: { opacity: 0.85 },
  hint: { paddingHorizontal: space.lg, paddingTop: space.md, textAlign: "center" },
  empty: { alignItems: "center", gap: space.md, padding: space.xl },
  list: { paddingHorizontal: space.lg, gap: space.sm },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    padding: space.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  rowBody: { flex: 1, gap: 2 },
  dimmed: { opacity: 0.45 },
});
