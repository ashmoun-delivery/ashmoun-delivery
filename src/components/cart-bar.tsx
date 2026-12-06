import Ionicons from "@expo/vector-icons/Ionicons";
import { router, usePathname } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { useEffect, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { cartCount, cartSubtotal, useCart } from "@/lib/cart";
import { colors, space } from "@/theme";
import { AppText } from "./app-text";

const HIDDEN_PATHS = ["/checkout", "/select-map", "/type-address", "/select-location"];
const HIDDEN_PREFIXES = ["/order/", "/shop", "/product"];

export function CartBar() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const lines = useCart((s) => s.lines);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(false);
    const t = setTimeout(() => setVisible(true), 150);
    return () => clearTimeout(t);
  }, [pathname]);

  if (!visible) return null;

  if (
    lines.length === 0 ||
    HIDDEN_PATHS.includes(pathname) ||
    HIDDEN_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  ) {
    return null;
  }
  const count = cartCount(lines);
  const subtotal = cartSubtotal(lines);

  return (
    <View style={[styles.wrap, { top: insets.top + space.xs }]} pointerEvents="box-none">
      <Pressable
        style={styles.button}
        accessibilityRole="button"
        accessibilityLabel={`السلة، ${count} منتجات`}
        onPress={() =>
          router.push({
            pathname: "/checkout",
            params: { subtotal: String(subtotal), count: String(count) },
          })
        }>
        <Ionicons name="cart-outline" size={24} color="#000" style={{ marginTop: -2 }} />
        <View style={styles.badge}>
          <AppText style={styles.badgeText}>{count}</AppText>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: space.lg,
    zIndex: 20,
  },
  button: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.ink,
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 10,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.05)",
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    color: "#fff",
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "800",
  },
});