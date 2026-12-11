import Ionicons from "@expo/vector-icons/Ionicons";
import type { FunctionReturnType } from "convex/server";
import { Link } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import type { api } from "@/convex/_generated/api";
import { AppText } from "@/components/app-text";
import { DishCard } from "@/components/dish-card";
import { ShopCard } from "@/components/shop-card";
import { colors, fonts, space } from "@/theme";

export type HomeSection = FunctionReturnType<typeof api.home.home>["sections"][number];

const RAIL_LIMIT = 10;

function Entries({ section, now }: { section: HomeSection; now: number }) {
  switch (section.kind) {
    case "products":
      return section.items.slice(0, RAIL_LIMIT).map(({ product, shop }) => (
        <DishCard key={product._id} product={product} shop={shop} now={now} subtitle={shop.name} showClosed style={styles.dish} />
      ));
    case "shops":
      return section.shops.slice(0, RAIL_LIMIT).map((shop) => (
        <View key={shop._id} style={styles.shop}>
          <ShopCard shop={shop} now={now} />
        </View>
      ));
    default: {
      const _exhaustive: never = section;
      return _exhaustive;
    }
  }
}

export function SectionRail({ section, now }: { section: HomeSection; now: number }) {
  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <AppText variant="title" style={styles.title} numberOfLines={1}>
          {section.title}
        </AppText>
        <Link href={{ pathname: "/home-section/[id]", params: { id: section._id } }} asChild>
          <Pressable accessibilityRole="link" accessibilityLabel={`كل ${section.title}`} style={({ pressed }) => [styles.all, pressed && styles.pressed]}>
            <View style={styles.allRow}>
              <AppText variant="caption" tone="primaryInk" style={styles.allLabel}>
                الكل
              </AppText>
              <Ionicons name="chevron-back" size={14} color={colors.primaryInk} />
            </View>
          </Pressable>
        </Link>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail} style={styles.bleed}>
        <Entries section={section} now={now} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.sm },
  header: { flexDirection: "row", alignItems: "center", gap: space.sm },
  title: { flex: 1 },
  all: { minHeight: 44, minWidth: 44, justifyContent: "center", alignItems: "center", paddingHorizontal: space.xs },
  allRow: { flexDirection: "row", alignItems: "center", gap: 2 },
  allLabel: { fontFamily: fonts.bold },
  pressed: { opacity: 0.6 },
  bleed: { marginHorizontal: -space.lg },
  rail: { gap: space.md, paddingHorizontal: space.lg },
  dish: { width: 150 },
  shop: { width: 260 },
});
