import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth } from "convex/react";
import { router } from "expo-router";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { useState, useEffect, useRef } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { normalizePhone } from "@/convex/lib/phone";
import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { FormScreen } from "@/components/form-screen";
import { GoogleButton } from "@/components/google-button";
import { TextField } from "@/components/text-field";
import { errorMessage } from "@/lib/errors";
import { colors, space } from "@/theme";

const AUTH_WAIT_MS = 15_000;

export default function Register() {
  const { signIn } = useAuthActions();
  const { isAuthenticated } = useConvexAuth();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const authReadyRef = useRef(isAuthenticated);

  useEffect(() => {
    authReadyRef.current = isAuthenticated;
  }, [isAuthenticated]);

  async function waitForAuth() {
    const deadline = Date.now() + AUTH_WAIT_MS;
    while (!authReadyRef.current && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    return authReadyRef.current;
  }

  async function submit() {
    const normalized = normalizePhone(phone);
    if (!normalized) return setError("رقم الجوال غير صحيح");
    setError(null);
    setSubmitting(true);
    try {
      await signIn("password", { flow: "signUp", name: name.trim(), phone: normalized, password });
      if (!(await waitForAuth())) throw new Error("auth did not start");
      router.replace("/");
    } catch (e) {
      setError(errorMessage(e, "هذا الرقم مسجّل مسبقًا، جرّب تسجيل الدخول"));
      setSubmitting(false);
    }
  }

  async function continueWithGoogle() {
    if (googleLoading) return;
    setError(null);
    setGoogleLoading(true);
    try {
      const redirectTo = Platform.OS === "web" ? window.location.origin : Linking.createURL("/");
      const { redirect } = await signIn("google", { redirectTo });

      if (Platform.OS === "web") return;

      if (!redirect) throw new Error("Google sign-in did not return a redirect URL");
      const result = await WebBrowser.openAuthSessionAsync(redirect.toString(), redirectTo);
      if (result.type !== "success") {
        setGoogleLoading(false);
        return;
      }

      const params = new URL(result.url).searchParams;
      if (params.get("error")) {
        setGoogleLoading(false);
        return;
      }
      const code = params.get("code");
      if (!code) throw new Error("Google sign-in did not return a code");

      const { signingIn } = await signIn("google", { code });
      if (!signingIn && !(await waitForAuth())) throw new Error("Google sign-in failed");
      router.replace("/");
    } catch (e) {
      setError(errorMessage(e, "تعذّر التسجيل باستخدام Google، حاول مرة أخرى"));
      setGoogleLoading(false);
    }
  }

  return (
    <FormScreen
      footer={
        <>
          <GoogleButton
            onPress={() => void continueWithGoogle()}
            loading={googleLoading}
            disabled={submitting}
          />
          <View style={styles.divider}>
            <View style={styles.rule} />
            <AppText variant="caption" tone="muted">
              أو
            </AppText>
            <View style={styles.rule} />
          </View>
          <Button label="إنشاء الحساب" loading={submitting} disabled={googleLoading} onPress={submit} />
        </>
      }>
      <View style={styles.form}>
        <AppText tone="muted">سجّل برقم جوالك ليتمكن المندوب من التواصل معك.</AppText>
        <TextField label="الاسم" autoComplete="name" value={name} onChangeText={setName} />
        <TextField
          label="رقم الجوال"
          placeholder="01xxxxxxxxx"
          keyboardType="phone-pad"
          autoComplete="tel"
          value={phone}
          onChangeText={setPhone}
        />
        <TextField
          label="كلمة المرور (8 أحرف على الأقل)"
          secureTextEntry
          autoComplete="new-password"
          value={password}
          onChangeText={setPassword}
        />
        {error ? <AppText tone="danger">{error}</AppText> : null}
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  form: { gap: space.lg },
  divider: { flexDirection: "row", alignItems: "center", gap: space.sm },
  rule: { flex: 1, height: 1, backgroundColor: colors.border },
});
