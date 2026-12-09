import { useQuery } from "convex/react";
import { Stack, useLocalSearchParams } from "expo-router";
import { FlatList, StyleSheet, View } from "react-native";
import { api } from "@/convex/_generated/api";
import { AppText } from "@/components/app-text";
import { ShopCard } from "@/components/shop-card";
import { Skeleton } from "@/components/skeleton";
import { Unavailable } from "@/components/unavailable";
import { useNow } from "@/lib/use-now";
import { radius, space } from "@/theme";

export default function CategoryShops() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const now = useNow();
  const category = useQuery(api.catalog.category, { categoryId: id });
  const shops = useQuery(api.catalog.shops, { categoryId: id });

  if (category === null) return <Unavailable message="القسم ده مش موجود" />;

  return (
    <>
      <Stack.Screen options={{ title: category ? `${category.emoji} ${category.name}` : "" }} />
      <FlatList
        data={shops ?? []}
        keyExtractor={(s) => s._id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <ShopCard shop={item} now={now} />}
        ListEmptyComponent={
          shops === undefined ? (
            <View style={styles.list}>
              <Skeleton height={210} radius={radius.lg} />
              <Skeleton height={210} radius={radius.lg} />
            </View>
          ) : (
            <AppText tone="muted">مفيش محلات في القسم ده لسه</AppText>
          )
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  list: { padding: space.lg, gap: space.md },
});
