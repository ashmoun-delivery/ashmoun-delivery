import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, View } from "react-native";
import { errorMessage } from "@/lib/errors";
import { showToast } from "@/lib/toast";
import { colors, type IconName } from "@/theme";

/** Runs an admin write in the background and shows its error as a toast. */
export function save(write: Promise<unknown>) {
  void write.catch((e: unknown) => showToast({ message: errorMessage(e, "ماتحفظش، جرب تاني"), tone: "error" }));
}

function IconButton({ icon, label, disabled = false, danger = false, onPress }: { icon: IconName; label: string; disabled?: boolean; danger?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <Ionicons name={icon} size={20} color={disabled ? colors.faint : danger ? colors.danger : colors.mutedInk} />
    </Pressable>
  );
}

type Props = { name: string; first: boolean; last: boolean; onMove: (step: -1 | 1) => void; onRemove: () => void };

export function RowActions({ name, first, last, onMove, onRemove }: Props) {
  return (
    <View style={styles.row}>
      <IconButton icon="arrow-up" label={`طلّع ${name} لفوق`} disabled={first} onPress={() => onMove(-1)} />
      <IconButton icon="arrow-down" label={`نزّل ${name} لتحت`} disabled={last} onPress={() => onMove(1)} />
      <IconButton icon="trash-outline" label={`امسح ${name}`} danger onPress={onRemove} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row" },
  button: { width: 40, height: 44, alignItems: "center", justifyContent: "center" },
  pressed: { opacity: 0.6 },
});
