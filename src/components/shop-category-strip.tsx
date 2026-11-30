import Ionicons from "@expo/vector-icons/Ionicons";
import { useQuery } from "convex/react";
import { Pressable, ScrollView, StyleSheet, View, Animated } from "react-native";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { colors, fonts, radius, space } from "@/theme";
import { AppText } from "./app-text";
import { CategoryArt } from "./category-art";
import { useState, useEffect } from "react";

// Shop-page categories for one section. They come from the `shopCategories`
// table (not the home-page `categories`), and selecting one filters the shops
// below to the shops linked to it. "الكل" clears the filter.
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
  const [expanded, setExpanded] = useState(false);
  const [animatedHeight] = useState(new Animated.Value(59));
  
  useEffect(() => {
    const targetHeight = expanded && categories ? Math.min(59 + categories.length * 59, 200) : 59;
    Animated.timing(animatedHeight, {
      toValue: targetHeight,
      duration: 250,
      useNativeDriver: false,
    }).start();
  }, [expanded, categories?.length]);

  if (categories === undefined) return <View style={styles.scrollView} />;

  return (
    <Animated.View style={[styles.scrollView, { height: animatedHeight }]}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} showsVerticalScrollIndicator={false}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: active === undefined }}
          accessibilityLabel={expanded ? "إخفاء الأقسام" : "عرض كل الأقسام"}
          onPress={() => {
            if (active !== undefined) onSelect(null);
            setExpanded(!expanded);
          }}
          style={styles.item}>
          <View style={[styles.circle, styles.allCircle, active === undefined && styles.circleActive]}>
            <Ionicons name={expanded ? "chevron-up" : "grid-outline"} size={18} color={colors.ink} />
          </View>
          <AppText style={[styles.label, active === undefined && styles.labelActive]}>{expanded ? "أقل" : "الكل"}</AppText>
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
                <CategoryArt name={category.name} emoji={category.emoji} size={30} />
              </View>
              <AppText numberOfLines={1} style={[styles.label, isActive && styles.labelActive]}>
                {category.name}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    overflow: 'hidden',
    // `flex: 0` compiles to `flex: 0 1 0%` on web, which ignores the animated
    // height and collapses the strip to zero rows.
    flexGrow: 0,
    flexShrink: 0,
  },
  row: {
    gap: space.sm,
    paddingHorizontal: space.lg,
    paddingTop: 0,
    paddingBottom: 0,
    paddingRight: space.xl,
  },
  item: { width: 64, alignItems: "center", gap: 1, height: 59, justifyContent: 'center' },
  circle: {
    width: 44,
    height: 44,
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
    fontSize: 11,
    lineHeight: 14,
    textAlign: "center",
    width: "100%",
  },
  labelActive: { color: colors.primary, fontFamily: fonts.bold },
});
