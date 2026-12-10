import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { colors, space, type IconName } from "@/theme";
import { AppText } from "./app-text";
import { Button } from "./button";

type Props = { icon: IconName; title: string; message: string };

export function SignedOut({ icon, title, message }: Props) {
  return (
    <View style={styles.box}>
      <View style={styles.circle}>
        <Ionicons name={icon} size={38} color={colors.primary} />
      </View>
      <AppText variant="title" style={styles.center}>
        {title}
      </AppText>
      <AppText tone="muted" style={styles.center}>
        {message}
      </AppText>
      <Button label="تسجيل الدخول" onPress={() => router.push("/sign-in")} style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: "center", gap: space.xs, paddingHorizontal: space.xl, paddingVertical: space.xxl },
  circle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: space.sm,
    backgroundColor: colors.primarySoft,
  },
  center: { textAlign: "center" },
  button: { alignSelf: "stretch", marginTop: space.md },
});
