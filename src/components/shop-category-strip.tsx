import Ionicons from "@expo/vector-icons/Ionicons";
import { useQuery } from "convex/react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { colors, fonts, radius, space } from "@/theme";
import { AppText } from "./app-text";
import { CategoryArt } from "./category-art";

// Shop-page categories for one section. They come from the `shopCategories`
// table (not the home-page `categories`), and selecting one filters the shops
// below to the shops linked to it. "الكل" clears the filter.
//
// The strip is always a single compact row: no expand/collapse.
export function ShopCategoryStrip({
  sectionSlug,
  active,
  onSelect,
}: {
  sectionSlug: string;
  active?: string;
  onSelect: (category: Doc<"shopCategories"> | null) => void;
}) {
  const categories = useQuery(api.shopCategories.listBySectionSlug, { sectionSlug });
  if (categories === undefined || categories.length === 0) return null;

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: active === undefined }}
          accessibilityLabel="كل المحلات"
          onPress={() => {
            if (active !== undefined) onSelect(null);
          }}
          style={styles.item}>
          <View style={[styles.circle, styles.allCircle, active === undefined && styles.circleActive]}>
            <Ionicons name="grid-outline" size={22} color={colors.ink} />
          </View>
          <AppText style={[styles.label, active === undefined && styles.labelActive]}>الكل</AppText>
        </Pressable>

        {categories.map((category) => {
          const isActive = active === category.slug || active === category._id;
          return (
            <Pressable
              key={category._id}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={category.name}
              onPress={() => {
                if (!isActive) onSelect(category);
              }}
              style={styles.item}>
              <View
                style={[
                  styles.circle,
                  { backgroundColor: category.tint || "#F8F1E7" },
                  isActive && styles.circleActive,
                ]}>
                <CategoryArt name={category.name} emoji={category.emoji} size={36} />
              </View>
              <AppText numberOfLines={1} style={[styles.label, isActive && styles.labelActive]}>
                {category.name}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 0,
    flexShrink: 0,
    overflow: "hidden",
  },
  row: {
    gap: space.xs,
    paddingHorizontal: space.lg,
    paddingRight: space.xl,
  },
  item: { width: 64, height: 82, alignItems: "center", justifyContent: "center", gap: 1 },
  circle: {
    width: 54,
    height: 54,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },
  allCircle: { backgroundColor: "#F1EAE1" },
  circleActive: { borderColor: colors.primary },
  label: {
    color: colors.ink,
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 16,
    textAlign: "center",
    width: "100%",
  },
  labelActive: { color: colors.primary, fontFamily: fonts.bold },
});
