import { useState } from "react";
import { Platform, StyleSheet, TextInput, View, type TextInputProps } from "react-native";
import { colors, fonts, radius, space } from "@/theme";
import { AppText } from "./app-text";

type Props = TextInputProps & { label: string };

export function TextField({ label, style, onFocus, onBlur, ...props }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <AppText variant="caption" style={styles.label}>
        {label}
      </AppText>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.placeholder}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[styles.input, focused && styles.focused, webNoOutline, style]}
        {...props}
      />
    </View>
  );
}

// RN's style types don't allow outlineStyle "none", the only way to drop the browser's
// focus ring; the border shows focus instead.
export const webNoOutline: object = Platform.OS === "web" ? { outlineStyle: "none" } : {};

const styles = StyleSheet.create({
  field: { gap: space.xs },
  label: { fontFamily: fonts.bold },
  input: {
    minHeight: 50,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: space.lg,
    fontFamily: fonts.medium,
    fontSize: 16,
    color: colors.ink,
    // Native RTL already aligns inputs to the right; web inputs use dir="auto".
    textAlign: Platform.OS === "web" ? "right" : undefined,
  },
  focused: { borderColor: colors.primary },
});
