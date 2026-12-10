import Ionicons from "@expo/vector-icons/Ionicons";
import { StyleSheet, View } from "react-native";
import { colors, space } from "@/theme";
import { AppText } from "./app-text";

export function DishNote({ note }: { note: string | undefined }) {
  if (!note) return null;
  return (
    <View style={styles.row}>
      <Ionicons name="pencil" size={12} color={colors.primaryInk} style={styles.icon} />
      <AppText variant="caption" tone="primaryInk" style={styles.text}>
        {note}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", gap: space.xs },
  icon: { marginTop: 4 },
  text: { flexShrink: 1 },
});
