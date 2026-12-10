import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { LayoutAnimationConfig, ZoomIn } from "react-native-reanimated";
import type { Doc } from "@/convex/_generated/dataModel";
import { isShopOpen } from "@/convex/lib/hours";
import { MAX_QUANTITY } from "@/convex/lib/pricing";
import { addToCart, useCart, usePlainLine } from "@/lib/cart";
import { colors, formatPrice, radius, space } from "@/theme";
import { AppText } from "./app-text";
import { Counter } from "./counter";
import { PhotoBox } from "./photo-box";
import { Pill } from "./pill";

type Props = {
  product: Doc<"products">;
  shop: Pick<Doc<"shops">, "_id" | "name" | "tint" | "hours" | "paused">;
  now: number;
  /** Second line under the name; the dish description when left out. */
  subtitle?: string;
  /** Tapping the photo or name. Opens the dish sheet when left out. */
  onOpen?: () => void;
  highlighted?: boolean;
  style?: StyleProp<ViewStyle>;
};

function fromPrice({ price, optionGroups }: Doc<"products">) {
  return optionGroups.reduce((total, group) => {
    const deltas = group.options.map((o) => o.priceDelta).sort((a, b) => a - b);
    const picked = deltas.filter((delta, i) => i < group.min || (delta < 0 && i < group.max));
    return total + picked.reduce((a, b) => a + b, 0);
  }, price);
}

/** Splits dishes into rows of two for the photo grid; a row's second cell is missing at an odd end. */
export function pairs<T>(items: T[]) {
  const rows: [T, ...T[]][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push([items[i], ...items.slice(i + 1, i + 2)]);
  return rows;
}

export function DishCard({ product, shop, now, subtitle, onOpen, highlighted = false, style }: Props) {
  const line = usePlainLine(product._id);
  const setQuantity = useCart((s) => s.setQuantity);
  const hasOptions = product.optionGroups.length > 0;
  const orderable = product.available && isShopOpen(shop, now);
  const openSheet = () => router.push({ pathname: "/product/[id]", params: { id: product._id } });

  function add() {
    if (hasOptions) return openSheet();
    void addToCart(
      { id: shop._id, name: shop.name },
      {
        productId: product._id,
        name: product.name,
        emoji: product.emoji,
        optionsLabel: "",
        selections: [],
        unitPrice: product.price,
        quantity: 1,
      },
    );
  }

  return (
    <View style={[styles.card, highlighted && styles.highlighted, style]}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={product.name}
        disabled={onOpen === undefined && !product.available}
        onPress={onOpen ?? openSheet}
        style={({ pressed }) => [styles.top, pressed && styles.pressed]}>
        <PhotoBox
          imageUrl={product.imageUrl}
          emoji={product.emoji}
          tint={shop.tint}
          emojiSize={48}
          style={[styles.photo, !product.available && styles.dimmed]}
        />
        <AppText variant="subtitle" numberOfLines={1} tone={product.available ? "ink" : "muted"}>
          {product.name}
        </AppText>
        {(subtitle ?? product.description) ? (
          <AppText variant="caption" tone="muted" numberOfLines={1}>
            {subtitle ?? product.description}
          </AppText>
        ) : null}
      </Pressable>
      <LayoutAnimationConfig skipEntering>
        <View style={styles.bottom}>
          <AppText variant="subtitle" tone={product.available ? "primary" : "muted"} style={styles.price}>
            {hasOptions ? `من ${formatPrice(fromPrice(product))}` : formatPrice(product.price)}
          </AppText>
          {!product.available ? (
            <Pill label="خلص النهارده" tone="muted" />
          ) : line && !hasOptions && orderable ? (
            <Animated.View entering={ZoomIn.duration(160)}>
              <Counter value={line.quantity} max={MAX_QUANTITY} removable onChange={(next) => setQuantity(line.key, next)} />
            </Animated.View>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`ضيف ${product.name}`}
              accessibilityState={{ disabled: !orderable }}
              disabled={!orderable}
              onPress={add}
              style={({ pressed }) => [styles.addTarget, pressed && styles.addPressed]}>
              <View style={[styles.add, !orderable && styles.addDisabled]}>
                <Ionicons name="add" size={22} color={colors.onPrimary} />
              </View>
            </Pressable>
          )}
        </View>
      </LayoutAnimationConfig>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.xs },
  highlighted: {
    padding: space.xs,
    margin: -space.xs - 2,
    borderRadius: radius.md + space.xs,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  top: { gap: 2 },
  pressed: { opacity: 0.85 },
  photo: { width: "100%", aspectRatio: 4 / 3, marginBottom: space.xs },
  dimmed: { opacity: 0.45 },
  bottom: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: space.xs },
  price: { flexShrink: 1 },
  addTarget: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  addPressed: { transform: [{ scale: 0.92 }] },
  add: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", backgroundColor: colors.primary },
  addDisabled: { opacity: 0.35 },
});
