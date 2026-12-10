import Ionicons from "@expo/vector-icons/Ionicons";
import { useAuthActions } from "@convex-dev/auth/react";
import { Link } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { normalizePhone } from "@/convex/lib/phone";
import { errorMessage } from "@/lib/errors";
import { colors, space } from "@/theme";
import { AppText } from "./app-text";
import { Button } from "./button";
import { TextField } from "./text-field";

export function SignInForm() {
  const { signIn } = useAuthActions();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    if (submitting) return;
    const normalized = normalizePhone(phone);
    if (!normalized) return setError("رقم الموبايل غير صحيح");
    setError(null);
    setSubmitting(true);
    try {
      await signIn("password", { flow: "signIn", phone: normalized, password });
    } catch (e) {
      setError(errorMessage(e, "رقم الموبايل أو كلمة المرور غلط"));
      setSubmitting(false);
    }
  }

  return (
    <View style={styles.form}>
      <TextField
        label="رقم الموبايل"
        placeholder="01xxxxxxxxx"
        keyboardType="phone-pad"
        autoComplete="tel"
        value={phone}
        onChangeText={setPhone}
      />
      <TextField
        label="كلمة المرور"
        secureTextEntry={!showPassword}
        trailing={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={showPassword ? "اخفي كلمة المرور" : "اظهر كلمة المرور"}
            onPress={() => setShowPassword((shown) => !shown)}
            hitSlop={4}>
            <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={22} color={colors.muted} />
          </Pressable>
        }
        autoComplete="current-password"
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={submit}
      />
      <Link href="/forgot-password" style={styles.link}>
        <AppText variant="caption" tone="primaryInk">
          نسيت كلمة المرور؟
        </AppText>
      </Link>
      {error ? <AppText tone="danger">{error}</AppText> : null}
      <Button label="تسجيل الدخول" loading={submitting} onPress={submit} />
      <Link href="/register" style={[styles.link, styles.center]}>
        <AppText variant="caption" tone="muted">
          معندكش حساب؟{" "}
          <AppText variant="caption" tone="primaryInk">
            سجل دلوقتي
          </AppText>
        </AppText>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: space.md },
  link: { paddingVertical: space.sm },
  center: { alignSelf: "center" },
});
