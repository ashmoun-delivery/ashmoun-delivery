import Ionicons from "@expo/vector-icons/Ionicons";
import { useState, type ComponentRef, type Ref } from "react";
import { Platform, Pressable, StyleSheet, TextInput, View } from "react-native";
import { colors, fonts, radius, space } from "@/theme";
import { webNoOutline } from "./text-field";

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  autoFocus?: boolean;
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

export function SearchBox({ value, onChangeText, placeholder, autoFocus, ref }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.box, focused && styles.focused]}>
      <Ionicons name="search" size={18} color={colors.muted} />
      <TextInput
        ref={ref}
        autoFocus={autoFocus}
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        returnKeyType="search"
        clearButtonMode="while-editing"
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[styles.input, webNoOutline]}
      />
      {value !== "" && Platform.OS !== "ios" ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="امسح البحث"
          onPress={() => onChangeText("")}
          style={styles.clear}>
          <Ionicons name="close-circle" size={20} color={colors.faint} />
        </Pressable>
      ) : null}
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
  clear: { width: 44, height: 44, marginEnd: -space.md, alignItems: "center", justifyContent: "center" },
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
