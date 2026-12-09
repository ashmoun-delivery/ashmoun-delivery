import { useSegments } from "expo-router";
import { Fragment, useEffect } from "react";
import { AccessibilityInfo, Platform, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeInDown, FadeOutDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FullWindowOverlay } from "react-native-screens";
import { hideToast, useToastStore } from "@/lib/toast";
import { colors, fonts, radius, space, TAB_BAR_HEIGHT } from "@/theme";
import { AppText } from "./app-text";
import { CART_BAR_SPACE } from "./cart-bar";

const SHOW_MS = 3000;
const SHOW_WITH_ACTION_MS = 5000;

// iOS presents sheets in their own window; only a full-window overlay draws above them.
const Overlay = Platform.OS === "ios" ? FullWindowOverlay : Fragment;

export function ToastHost() {
  const toast = useToastStore((s) => s.toast);
  const cartBarShown = useToastStore((s) => s.cartBars > 0);
  const segments: readonly string[] = useSegments();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!toast) return;
    if (Platform.OS !== "web") AccessibilityInfo.announceForAccessibility(toast.message);
    const timer = setTimeout(() => hideToast(toast.id), toast.action ? SHOW_WITH_ACTION_MS : SHOW_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const tabBar = segments.includes("(tabs)") ? TAB_BAR_HEIGHT : 0;
  const bottom = insets.bottom + tabBar + (cartBarShown ? CART_BAR_SPACE : space.lg);

  return (
    <Overlay>
      <View pointerEvents="box-none" style={[styles.layer, { bottom }]}>
        {toast ? (
          <Animated.View
            key={toast.id}
            entering={FadeInDown.duration(180)}
            exiting={FadeOutDown.duration(150)}
            accessibilityLiveRegion="polite"
            aria-live="polite"
            style={[styles.toast, toast.tone === "error" && styles.error]}>
            {toast.icon ? <AppText style={styles.icon}>{toast.icon}</AppText> : null}
            <AppText variant="caption" tone="onPrimary" style={styles.message}>
              {toast.message}
            </AppText>
            {toast.action ? (
              <Pressable
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => {
                  toast.action?.onPress();
                  hideToast(toast.id);
                }}
                style={styles.action}>
                <AppText variant="caption" style={styles.actionLabel}>
                  {toast.action.label}
                </AppText>
              </Pressable>
            ) : null}
          </Animated.View>
        ) : null}
      </View>
    </Overlay>
  );
}

const styles = StyleSheet.create({
  layer: { position: "absolute", left: space.md, right: space.md },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    minHeight: 48,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.md + 2,
    backgroundColor: colors.ink,
    boxShadow: "0 6px 16px rgba(0, 0, 0, 0.18)",
  },
  error: { backgroundColor: colors.toastError },
  icon: { fontSize: 18, lineHeight: 26 },
  message: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, lineHeight: 22 },
  action: { minHeight: 36, justifyContent: "center", paddingHorizontal: space.xs },
  actionLabel: { fontFamily: fonts.bold, color: colors.toastAction },
});
