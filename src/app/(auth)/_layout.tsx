import { Stack } from "expo-router";
import { stackScreenOptions } from "@/theme";

export default function AuthLayout() {
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="sign-in" options={{ headerShown: true, title: "تسجيل الدخول" }} />
      <Stack.Screen name="register" options={{ headerShown: true, title: "حساب جديد" }} />
      <Stack.Screen name="forgot-password" options={{ headerShown: true, title: "استعادة كلمة المرور" }} />
    </Stack>
  );
}
