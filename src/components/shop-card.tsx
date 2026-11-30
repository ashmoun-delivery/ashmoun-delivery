import { router } from "expo-router";
import { Pressable, StyleSheet, View, Image } from "react-native";
import type { Doc } from "@/convex/_generated/dataModel";
import { colors, formatPrice, radius, space } from "@/theme";
import { AppText } from "./app-text";
import { EmojiTile } from "./emoji-tile";
import Ionicons from "@expo/vector-icons/Ionicons";

export function ShopCard({ shop, now }: { shop: Doc<"shops"> & { kind?: string }; now: number }) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push({ pathname: "/shop/[slug]", params: { slug: shop.slug ?? shop._id } })}
      style={styles.card}>
      <View style={styles.imageContainer}>
        {shop.imageUrl ? (
          <Image
            source={{ uri: shop.imageUrl }}
            style={styles.cardImage}
            resizeMode="cover"
          />
        ) : (
          <EmojiTile emoji={shop.emoji} tint={shop.tint} size={100} />
        )}
      </View>
      <View style={styles.info}>
        <AppText variant="subtitle" numberOfLines={1} style={styles.name}>
          {shop.name}
        </AppText>

        <AppText variant="caption" tone="muted">
          {shop.kind}
        </AppText>

        <View style={styles.metaRow}>
          {shop.rating != null && shop.reviewsCount != null && shop.reviewsCount > 0 && (
            <View style={styles.ratingRow}>
              <Ionicons name="star" size={14} color={colors.warning} />
              <AppText variant="caption" style={styles.ratingText}>
                {shop.rating.toFixed(1)} ({shop.reviewsCount} تقييم)
              </AppText>
            </View>
          )}

          {shop.prepMinutes != null && (
            <View style={styles.prepRow}>
              <Ionicons name="time" size={14} color={colors.muted} />
              <AppText variant="caption" tone="muted">
                {shop.prepMinutes} دقيقة
              </AppText>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.md,
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
  },
  info: {
    flex: 1,
    gap: space.xs,
    minWidth: 0,
  },
  name: { fontWeight: "700" },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    flexWrap: "wrap",
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  ratingText: {
    color: colors.ink,
  },
  prepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  imageContainer: {
    width: 80,
    height: 80,
    borderRadius: radius.md,
    overflow: "hidden",
    backgroundColor: colors.surface,
    flexShrink: 0,
  },
  cardImage: {
    width: "100%",
    height: "100%",
  },
});
