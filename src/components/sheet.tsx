import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, type PropsWithChildren, type ReactNode } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius, space } from "@/theme";

const web = Platform.OS === "web";
// iOS already pads a fitToContents sheet by the bottom inset.
const ios = Platform.OS === "ios";

/**
 * Stack.Screen options for a route that renders <Sheet>. Native platforms use a form sheet
 * sized to its content; Expo Router renders form sheets as full pages on web, so web gets a
 * transparent modal and <Sheet> draws the panel itself.
 */
export const sheetOptions = web
  ? ({ presentation: "transparentModal", headerShown: false, contentStyle: { backgroundColor: "transparent" } } as const)
  : ({
      presentation: "formSheet",
      sheetAllowedDetents: "fitToContents",
      sheetGrabberVisible: true,
      sheetCornerRadius: radius.xl,
      headerShown: false,
      contentStyle: { backgroundColor: colors.background },
    } as const);

type Props = PropsWithChildren<{ footer?: ReactNode }>;

export function Sheet({ children, footer }: Props) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!web) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") router.back();
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);

  const panel = (
    <View style={[styles.panel, web && styles.webPanel]} role={web ? "dialog" : undefined} aria-modal={web}>
      {/* react-native-screens stretches a ScrollView it finds on a form sheet's first-subview chain, or
          directly in its safe-area container, to the whole sheet, which puts the footer over the body.
          This first child and the uncollapsed wrapper keep the ScrollView out of both lookups. */}
      <View collapsable={false} style={web && styles.webTop}>
        {web ? (
          <>
            <View style={styles.grabber} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="اقفل"
              onPress={() => router.back()}
              style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
              <Ionicons name="close" size={22} color={colors.ink} />
            </Pressable>
          </>
        ) : null}
      </View>
      <View collapsable={false} style={styles.body}>
        <ScrollView style={{ flexGrow: 0, maxHeight: height * 0.7 }} contentContainerStyle={styles.content}>
          {children}
        </ScrollView>
      </View>
      <View style={[styles.footer, footer ? styles.footerLine : null, { paddingBottom: (ios ? 0 : insets.bottom) + space.md }]}>
        {footer}
      </View>
    </View>
  );

  if (!web) return panel;
  return (
    <View style={styles.webRoot}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="اقفل"
        onPress={() => router.back()}
        style={[StyleSheet.absoluteFill, styles.scrim]}
      />
      {panel}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: colors.background },
  webRoot: { flex: 1, justifyContent: "flex-end" },
  scrim: { backgroundColor: colors.scrim },
  webPanel: { borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl },
  webTop: { height: 44, alignItems: "center", justifyContent: "center" },
  grabber: { width: 38, height: 4, borderRadius: 2, backgroundColor: colors.border },
  close: { position: "absolute", start: space.sm, width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  pressed: { opacity: 0.6 },
  body: { flexShrink: 1 },
  content: { padding: space.xl, paddingTop: space.lg, gap: space.xl },
  footer: { paddingHorizontal: space.xl, paddingTop: space.md, gap: space.sm },
  footerLine: { borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.background },
});
