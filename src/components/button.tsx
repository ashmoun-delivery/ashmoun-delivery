import { ActivityIndicator, Pressable, StyleSheet, type PressableProps } from "react-native";
import { colors, fonts, radius, space } from "@/theme";
import { AppText } from "./app-text";

type Props = Omit<PressableProps, "children"> & {
  label: string;
  kind?: "primary" | "secondary" | "danger";
  /** Compact fits list rows and cards; regular is for a screen's main action. */
  size?: "regular" | "compact";
  loading?: boolean;
};

export function Button({ label, kind = "primary", size = "regular", loading = false, disabled, style, ...props }: Props) {
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={inactive}
      style={(state) => [
        styles.base,
        styles[kind],
        size === "compact" && styles.compact,
        inactive && styles.inactive,
        state.pressed && styles.pressed,
        typeof style === "function" ? style(state) : style,
      ]}
      {...props}>
      {loading ? (
        <ActivityIndicator color={kind === "primary" ? colors.onPrimary : colors.primary} />
      ) : (
        <AppText
          variant={size === "compact" ? "caption" : "subtitle"}
          style={size === "compact" && styles.compactLabel}
          tone={kind === "primary" ? "onPrimary" : kind === "danger" ? "dangerInk" : "primaryInk"}>
          {label}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 50,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space.xl,
  },
  primary: { backgroundColor: colors.primary, boxShadow: "0 6px 14px rgba(217, 72, 15, 0.22)" },
  secondary: { backgroundColor: colors.primarySoft },
  danger: { backgroundColor: colors.dangerSoft },
  compact: { minHeight: 44, borderRadius: radius.sm, paddingHorizontal: space.lg, boxShadow: "none" },
  compactLabel: { fontFamily: fonts.bold },
  inactive: { opacity: 0.5, boxShadow: "none" },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
});
