import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { LayoutAnimationConfig, ZoomIn } from "react-native-reanimated";
import { haptics } from "@/lib/haptics";
import { colors, fonts, radius } from "@/theme";
import { AppText } from "./app-text";

type Props = {
  value: number;
  max: number;
  onChange: (next: number) => void;
  /** At 1 the minus becomes a trash button that sets 0, for removing a cart line. */
  removable?: boolean;
};

export function Counter({ value, max, onChange, removable = false }: Props) {
  const trash = removable && value === 1;
  return (
    <View style={styles.counter}>
      <Step
        icon={trash ? "trash-outline" : "remove"}
        label={trash ? "شيل من السلة" : "قلل الكمية"}
        disabled={!removable && value <= 1}
        tone={trash ? "danger" : "plain"}
        onPress={() => onChange(value - 1)}
      />
      <LayoutAnimationConfig skipEntering>
        <Animated.View key={value} entering={ZoomIn.duration(140)}>
          <AppText variant="subtitle" style={styles.value}>
            {value}
          </AppText>
        </Animated.View>
      </LayoutAnimationConfig>
      <Step
        icon="add"
        label="زود الكمية"
        disabled={value >= max}
        tone="filled"
        onPress={() => {
          haptics.tap();
          onChange(value + 1);
        }}
      />
    </View>
  );
}

type StepProps = {
  icon: "add" | "remove" | "trash-outline";
  label: string;
  disabled: boolean;
  tone: "plain" | "filled" | "danger";
  onPress: () => void;
};

function Step({ icon, label, disabled, tone, onPress }: StepProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.target, disabled && styles.disabled, pressed && styles.pressed]}>
      <View style={[styles.circle, styles[tone]]}>
        <Ionicons
          name={icon}
          size={20}
          color={tone === "filled" ? colors.onPrimary : tone === "danger" ? colors.danger : colors.primary}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  counter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  value: { minWidth: 24, textAlign: "center", fontFamily: fonts.bold },
  target: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  circle: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  plain: { backgroundColor: colors.surface },
  filled: { backgroundColor: colors.primary },
  danger: { backgroundColor: colors.surface },
  disabled: { opacity: 0.4 },
  pressed: { transform: [{ scale: 0.92 }] },
});
