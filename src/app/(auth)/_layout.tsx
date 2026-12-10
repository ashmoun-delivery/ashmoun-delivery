import Ionicons from "@expo/vector-icons/Ionicons";
import { useConvexAuth } from "convex/react";
import { router, Stack, useNavigation } from "expo-router";
import { useCallback, useEffect } from "react";
import { Pressable, StyleSheet } from "react-native";
import { colors, space, stackScreenOptions } from "@/theme";

export default function AuthLayout() {
  const { isAuthenticated } = useConvexAuth();
  const navigation = useNavigation();

  const leave = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
    else router.replace("/");
  }, [navigation]);

  useEffect(() => {
    if (isAuthenticated) leave();
  }, [isAuthenticated, leave]);

  return (
    <Stack
      screenOptions={({ navigation: stack }) => ({
        ...stackScreenOptions,
        headerLeft: () => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="رجوع"
            onPress={() => (stack.getState().index > 0 ? stack.goBack() : leave())}
            hitSlop={12}
            style={styles.back}>
            <Ionicons name="arrow-forward" size={24} color={colors.ink} />
          </Pressable>
        ),
      })}>
      <Stack.Screen name="sign-in" options={{ title: "" }} />
      <Stack.Screen name="register" options={{ title: "حساب جديد" }} />
      <Stack.Screen name="forgot-password" options={{ title: "استعادة كلمة المرور" }} />
    </Stack>
  );
}

const styles = StyleSheet.create({
  back: { padding: space.sm },
});
