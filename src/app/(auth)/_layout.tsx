import { useConvexAuth } from "convex/react";
import { router, Stack, useNavigation } from "expo-router";
import { useEffect } from "react";
import { stackScreenOptions } from "@/theme";

export default function AuthLayout() {
  const { isAuthenticated } = useConvexAuth();
  const navigation = useNavigation();

  useEffect(() => {
    if (!isAuthenticated) return;
    if (navigation.canGoBack()) navigation.goBack();
    else router.replace("/");
  }, [isAuthenticated, navigation]);

  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="sign-in" options={{ title: "" }} />
      <Stack.Screen name="register" options={{ title: "حساب جديد" }} />
      <Stack.Screen name="forgot-password" options={{ title: "استعادة كلمة المرور" }} />
    </Stack>
  );
}
