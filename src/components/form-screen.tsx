import { useRef, useState, type ComponentRef, type PropsWithChildren, type ReactNode } from "react";
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useToastClearance } from "@/lib/toast";
import { colors, space } from "@/theme";

/** Fills a screen and shrinks above the keyboard, so a fixed footer stays in view. */
export function KeyboardFrame({ children }: PropsWithChildren) {
  const frame = useRef<ComponentRef<typeof View>>(null);
  const [windowTop, setWindowTop] = useState(0);
  return (
    <View ref={frame} style={styles.safe} onLayout={() => frame.current?.measureInWindow((_x, y) => setWindowTop(y))}>
      <SafeAreaView style={styles.safe} edges={["bottom"]}>
        {/* KeyboardAvoidingView measures itself inside its parent, so the header above needs this offset. */}
        <KeyboardAvoidingView
          style={styles.safe}
          behavior="padding"
          keyboardVerticalOffset={windowTop}>
          {children}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

type Props = PropsWithChildren<{ footer?: ReactNode }>;

export function FormScreen({ children, footer }: Props) {
  const [footerHeight, setFooterHeight] = useState(0);
  useToastClearance(footer ? footerHeight + space.sm : 0);
  return (
    <KeyboardFrame>
      <ScrollView
        style={styles.safe}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      {footer ? (
        <View style={styles.footer} onLayout={(e) => setFooterHeight(e.nativeEvent.layout.height)}>
          {footer}
        </View>
      ) : null}
    </KeyboardFrame>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: space.xl, gap: space.lg },
  footer: {
    paddingHorizontal: space.xl,
    paddingTop: space.md,
    paddingBottom: space.lg,
    gap: space.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
});
