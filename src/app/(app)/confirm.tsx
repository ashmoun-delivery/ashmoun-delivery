import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { colors, fonts, space } from "@/theme";
import { router } from "expo-router";
import { Platform, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ConfirmOrder() {
  return (
    <SafeAreaView style={styles.screen} edges={Platform.OS === "web" ? [] : undefined}>
      <View style={styles.badge}>
        <AppText style={styles.check}>✓</AppText>
      </View>
      <AppText variant="display" style={styles.center}>
        تم إرسال طلبك الخاص
      </AppText>
      <AppText style={styles.hint}>
        استلمنا طلبك وسنتواصل معك في أقرب وقت لتأكيد الموعد والتفاصيل.
      </AppText>
      <View style={styles.actions}>
        <Button label="العودة للرئيسية" onPress={() => { router.dismissAll(); router.navigate("/"); }} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: "center", justifyContent: "center", gap: space.md, padding: space.xl },
  badge: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.successSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  check: { fontSize: 48, lineHeight: 64, color: colors.success },
  center: { textAlign: "center", fontFamily: fonts.black },
  hint: { textAlign: "center", fontSize: 14, color: colors.muted },
  actions: { alignSelf: "stretch", gap: space.sm },
});
