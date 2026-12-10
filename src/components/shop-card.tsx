import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import type { Doc } from "@/convex/_generated/dataModel";
import { useEtaMinutes } from "@/lib/eta";
import { card, colors, formatPrice, radius, space } from "@/theme";
import { AppText } from "./app-text";
import { PhotoBox } from "./photo-box";
import { ShopStatusPill, shopState } from "./shop-status";

export function ShopCard({ shop, now }: { shop: Doc<"shops">; now: number }) {
  const open = shopState(shop, now) === "open";
  const etaMinutes = useEtaMinutes(shop.prepMinutes);
  const facts = [shop.description, shop.minOrder > 0 ? `أقل طلب ${formatPrice(shop.minOrder)}` : null].filter(Boolean);
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push({ pathname: "/shop/[id]", params: { id: shop._id } })}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View>
        <PhotoBox
          imageUrl={shop.imageUrl}
          emoji={shop.emoji}
          tint={shop.tint}
          emojiSize={56}
          style={[styles.cover, !open && styles.dimmed]}
        />
        {open && etaMinutes !== undefined ? (
          <View style={styles.overlay}>
            <View style={styles.time}>
              <Ionicons name="time-outline" size={14} color={colors.ink} />
              <AppText variant="caption" style={styles.timeText}>
                {etaMinutes} د
              </AppText>
            </View>
          </View>
        ) : null}
      </View>
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <AppText variant="subtitle" numberOfLines={1} style={styles.name}>
            {shop.name}
          </AppText>
          {open ? (
            <>
              <Ionicons name="star" size={14} color={colors.warning} />
              <AppText variant="caption" style={styles.rating}>
                {shop.rating.toFixed(1)}
              </AppText>
            </>
          ) : (
            <ShopStatusPill shop={shop} now={now} />
          )}
        </View>
        <AppText variant="caption" tone="muted" numberOfLines={1}>
          {facts.join(" · ")}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: card,
  pressed: { opacity: 0.9 },
  cover: {
    height: 150,
    borderRadius: 0,
    borderTopLeftRadius: radius.lg - 1,
    borderTopRightRadius: radius.lg - 1,
  },
  dimmed: { opacity: 0.45 },
  // react-native-web turns start/end into physical left/right; a full-width row follows RTL on every platform.
  overlay: {
    position: "absolute",
    bottom: space.sm,
    left: space.sm,
    right: space.sm,
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  time: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: space.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  timeText: { fontVariant: ["tabular-nums"] },
  body: { paddingHorizontal: space.md, paddingTop: space.sm, paddingBottom: space.md, gap: 2 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  name: { flex: 1 },
  rating: { fontVariant: ["tabular-nums"] },
});
