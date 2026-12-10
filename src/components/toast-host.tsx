import Ionicons from "@expo/vector-icons/Ionicons";
import { useSegments } from "expo-router";
import { Fragment, useEffect } from "react";
import { AccessibilityInfo, Platform, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FullWindowOverlay } from "react-native-screens";
import { hideToast, useToastStore } from "@/lib/toast";
import { colors, fonts, radius, space, TAB_BAR_HEIGHT } from "@/theme";
import { AppText } from "./app-text";

const SHOW_MS = 3000;
const SHOW_WITH_ACTION_MS = 5000;

// On iOS only a FullWindowOverlay draws above native sheets, and it lands above them only when it
// mounts after they open, so each toast mounts its own overlay.
const Overlay = Platform.OS === "ios" ? FullWindowOverlay : Fragment;

export function ToastHost() {
  const toast = useToastStore((s) => s.toast);
  const clearance = useToastStore((s) => Math.max(space.lg, ...Object.values(s.clearances)));
  const segments: readonly string[] = useSegments();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!toast) return;
    if (Platform.OS !== "web") AccessibilityInfo.announceForAccessibility(toast.message);
    const timer = setTimeout(() => hideToast(toast.id), toast.action ? SHOW_WITH_ACTION_MS : SHOW_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const tabBar = segments.includes("(tabs)") ? TAB_BAR_HEIGHT : 0;
  const bottom = insets.bottom + tabBar + clearance;

  // A live region announces only text that changes inside it, so on web it stays mounted.
  const liveRegion =
    Platform.OS === "web" ? (
      <AppText role="status" aria-live="polite" style={styles.visuallyHidden}>
        <AppText key={toast?.id}>{toast?.message ?? ""}</AppText>
      </AppText>
    ) : null;

  if (!toast) return liveRegion;

  return (
    <>
      {liveRegion}
      <Overlay key={toast.id}>
        <View pointerEvents="box-none" style={[styles.layer, { bottom }]}>
          <Animated.View entering={FadeInDown.duration(180)}>
            <Pressable
              accessibilityHint="اقفل التنبيه"
              onPress={() => hideToast(toast.id)}
              style={[styles.toast, toast.tone === "error" && styles.error]}>
              {toast.icon ? <Ionicons name={toast.icon} size={20} color={colors.onPrimary} /> : null}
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
            </Pressable>
          </Animated.View>
        </View>
      </Overlay>
    </>
  );
}

const styles = StyleSheet.create({
  visuallyHidden: { position: "absolute", width: 1, height: 1, overflow: "hidden", opacity: 0 },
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
  message: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, lineHeight: 22 },
  action: { minHeight: 36, justifyContent: "center", paddingHorizontal: space.xs },
  actionLabel: { fontFamily: fonts.bold, color: colors.toastAction },
});
