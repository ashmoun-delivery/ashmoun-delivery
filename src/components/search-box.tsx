import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { Platform, StyleSheet, TextInput, View } from "react-native";
import { colors, fonts, radius, space } from "@/theme";
import { webNoOutline } from "./text-field";

type Props = { value: string; onChangeText: (text: string) => void; placeholder: string; autoFocus?: boolean };

export function SearchBox({ value, onChangeText, placeholder, autoFocus = false }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.box, focused && styles.focused]}>
      <Ionicons name="search" size={18} color={colors.muted} />
      <TextInput
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        returnKeyType="search"
        clearButtonMode="while-editing"
        autoFocus={autoFocus}
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[styles.input, webNoOutline]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: space.md,
  },
  focused: { borderColor: colors.primary },
  input: {
    flex: 1,
    minHeight: 46,
    fontFamily: fonts.medium,
    fontSize: 15,
    color: colors.ink,
    // Native RTL already aligns inputs to the right; web inputs use dir="auto".
    textAlign: Platform.OS === "web" ? "right" : undefined,
  },
});
