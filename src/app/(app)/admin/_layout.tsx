import Ionicons from "@expo/vector-icons/Ionicons";
import { router, Stack } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, space, stackScreenOptions } from "@/theme";

export default function AdminLayout() {
  const insets = useSafeAreaInsets();
  return (
    // Admin pages are full-bleed scroll views, so the bottom inset lives here
    // instead of being repeated on every screen.
    <View style={[styles.root, { paddingBottom: insets.bottom }]}>
      <Stack screenOptions={stackScreenOptions}>
        <Stack.Screen
          name="index"
          options={{
            title: "لوحة التحكم",
            headerLeft: () => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="العودة للتطبيق"
                onPress={() => (router.canGoBack() ? router.back() : router.replace("/profile"))}
                hitSlop={12}
                style={styles.back}>
                <Ionicons name="arrow-forward" size={24} color={colors.ink} />
              </Pressable>
            ),
          }}
        />
        <Stack.Screen name="order/[id]" options={{ title: "" }} />
        <Stack.Screen name="drivers" options={{ title: "المندوبين" }} />
        <Stack.Screen name="zones" options={{ title: "مناطق التوصيل" }} />
        <Stack.Screen name="shops" options={{ title: "المحلات" }} />
        <Stack.Screen name="categories" options={{ title: "الأقسام" }} />
        <Stack.Screen name="shop-categories" options={{ title: "أقسام المحلات" }} />
        <Stack.Screen name="shop/[id]" options={{ title: "" }} />
      </Stack>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  back: { padding: space.sm },
});
