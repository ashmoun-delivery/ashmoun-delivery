import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { AppText } from "@/components/app-text";
import { colors, fonts, radius, space } from "@/theme";

export default function Cart() {
  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <AppText style={styles.title}>السلة</AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="مسح السلة"
          onPress={() => {}}>
          <Ionicons name="trash-outline" size={24} color={colors.muted} />
        </Pressable>
      </View>

      <AppText style={styles.emptyTitle}>السلة فارغة</AppText>
      <AppText style={styles.emptySubtitle}>أضف بعض العناصر لتبدأ طلبك</AppText>

      <Pressable style={styles.browseButton} onPress={() => router.navigate("/")}>
        <AppText style={styles.browseButtonText}>تصفح المتاجر</AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { fontFamily: fonts.black, fontSize: 20, color: colors.ink },
  emptyTitle: { textAlign: "center", marginTop: 80, fontFamily: fonts.black, fontSize: 22, color: colors.ink },
  emptySubtitle: { textAlign: "center", marginTop: 8, fontSize: 15, color: colors.muted },
  browseButton: {
    marginTop: 24,
    marginHorizontal: space.lg,
    paddingVertical: 16,
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    alignItems: "center",
  },
  browseButtonText: { color: "#fff", fontFamily: fonts.bold, fontSize: 16 },
});
