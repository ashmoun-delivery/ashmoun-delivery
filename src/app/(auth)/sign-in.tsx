import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth } from "convex/react";
import { Link, router } from "expo-router";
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

export default function Login() {
  const { signIn } = useAuthActions();
  const { isAuthenticated } = useConvexAuth();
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
    if (submitting) return;
    const normalized = normalizePhone(phone);
    if (!normalized) return setError("رقم الجوال غير صحيح");
    setError(null);
    setSubmitting(true);
    try {
      await signIn("password", { flow: "signIn", phone: normalized, password });
      // Wait for Convex to confirm the auth token with the server before
      // navigating. Otherwise the `me` query on the profile page goes out
      // unauthenticated and returns null, showing login buttons instead of
      // account data.
      if (!(await waitForAuth())) throw new Error("auth did not start");
      router.replace("/");
    } catch (e) {
      setError(errorMessage(e, "رقم الجوال أو كلمة المرور غير صحيحة"));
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

      // On web `signIn` already navigates to Google, so there is nothing left to do.
      if (Platform.OS === "web") return;

      if (!redirect) throw new Error("Google sign-in did not return a redirect URL");
      const result = await WebBrowser.openAuthSessionAsync(redirect.toString(), redirectTo);
      if (result.type !== "success") {
        // The user closed or dismissed the Google sheet; this is not an error.
        setGoogleLoading(false);
        return;
      }

      const params = new URL(result.url).searchParams;
      // Consent denied / provider error: treat it as a cancellation, not a failure.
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
      setError(errorMessage(e, "تعذّر تسجيل الدخول باستخدام Google، حاول مرة أخرى"));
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
          <Button
            label="تسجيل الدخول"
            loading={submitting}
            disabled={googleLoading}
            onPress={submit}
          />
          <View style={styles.links}>
            <Link href="/forgot-password" style={styles.link}>
              <AppText variant="caption" tone="primaryInk">
                نسيت كلمة المرور؟
              </AppText>
            </Link>
            <Link href="/register" style={styles.link}>
              <AppText variant="caption" tone="primaryInk">
                ليس لديك حساب؟ سجّل الآن
              </AppText>
            </Link>
          </View>
        </>
      }>
      <View style={styles.form}>
        <AppText variant="title">مرحبًا بعودتك</AppText>
        <TextField
          label="رقم الجوال"
          placeholder="01xxxxxxxxx"
          keyboardType="phone-pad"
          autoComplete="tel"
          value={phone}
          onChangeText={setPhone}
        />
        <TextField
          label="كلمة المرور"
          secureTextEntry
          autoComplete="current-password"
          value={password}
          onChangeText={setPassword}
          onSubmitEditing={submit}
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
  links: { flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap", columnGap: space.lg },
  link: { paddingVertical: space.sm },
});
