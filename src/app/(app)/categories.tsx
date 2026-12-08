import { useQuery } from "convex/react";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { api } from "@/convex/_generated/api";
import { CategoryArt } from "@/components/category-art";
import { AppText } from "@/components/app-text";
import { useResponsive } from "@/lib/responsive";
import { colors, fonts, radius, space } from "@/theme";

export default function Categories() {
  const categories = useQuery(api.catalog.categories);
  const { width } = useResponsive();
  const columns = width >= 1024 ? 6 : width >= 480 ? 4 : 3;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      {categories === undefined ? (
        <ActivityIndicator color={colors.primary} style={styles.loading} />
      ) : categories.length === 0 ? (
        <AppText tone="muted" style={styles.empty}>
          لا توجد أقسام بعد
        </AppText>
      ) : (
        <View style={styles.grid}>
          {categories.map((category) => (
            <Pressable
              key={category._id}
              accessibilityRole="link"
              accessibilityLabel={category.name}
              onPress={() =>
                router.push({
                  pathname: "/category/[slug]",
                  params: { slug: category.slug ?? category._id },
                })
              }
              style={[styles.item, { width: `${100 / columns}%` }]}>
              <View style={[styles.tile, { backgroundColor: category.tint || "#F8F1E7" }]}>
                <CategoryArt name={category.name} emoji={category.emoji} imageUrl={category.imageUrl} size={52} />
              </View>
              <AppText numberOfLines={2} style={styles.label}>
                {category.name}
              </AppText>
            </Pressable>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.md, paddingBottom: space.xxl },
  loading: { marginTop: space.xxl },
  empty: { textAlign: "center", marginTop: space.xxl },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  item: { alignItems: "center", gap: space.xs, padding: space.xs },
  tile: {
    width: "100%",
    aspectRatio: 1,
    maxWidth: 110,
    borderRadius: radius.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  emoji: { fontSize: 40 },
  label: {
    color: colors.ink,
    fontFamily: fonts.bold,
    fontSize: 13,
    lineHeight: 18,
    textAlign: "center",
  },
});
