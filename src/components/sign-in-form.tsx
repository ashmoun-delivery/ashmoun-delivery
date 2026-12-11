import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { api } from "@/convex/_generated/api";
import { normalizePhone, toLatinDigits } from "@/convex/lib/phone";
import { errorMessage } from "@/lib/errors";
import { useNow } from "@/lib/use-now";
import { colors, fonts, space } from "@/theme";
import { AppText } from "./app-text";
import { Sheet } from "./sheet";
import { Button } from "./button";
import { TextField } from "./text-field";

const CODE_LENGTH = 6;
const RESEND_AFTER_S = 60;

export function SignInForm({ checkout }: { checkout: boolean }) {
  const { isAuthenticated } = useConvexAuth();
  const me = useQuery(api.users.me, isAuthenticated ? {} : "skip");
  return (
    <Sheet>
      {!isAuthenticated ? <PhoneCodeForm checkout={checkout} /> : me?.name === "" ? <NameForm /> : <ActivityIndicator color={colors.primary} />}
    </Sheet>
  );
}

type Sent = { phone: string; sentAt: number };
type Step = { kind: "phone"; sent?: Sent } | ({ kind: "code"; resent: boolean } & Sent);

function PhoneCodeForm({ checkout }: { checkout: boolean }) {
  const { signIn } = useAuthActions();
  const [step, setStep] = useState<Step>({ kind: "phone" });
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function send(normalized: string) {
    setError(null);
    setSubmitting(true);
    try {
      await signIn("phone", { phone: normalized });
      setCode("");
      setStep({ kind: "code", phone: normalized, sentAt: Date.now(), resent: step.kind === "code" });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSubmitting(false);
    }
  }

  function requestCode() {
    if (submitting) return;
    const normalized = normalizePhone(phone);
    if (!normalized) return setError("رقم الموبايل غير صحيح");
    if (step.kind === "phone" && step.sent?.phone === normalized) return setStep({ kind: "code", ...step.sent, resent: false });
    void send(normalized);
  }

  async function verify(sentTo: string, value: string) {
    if (submitting) return;
    if (value.length !== CODE_LENGTH) return setError("اكتب الكود اللي وصلك (6 أرقام)");
    setError(null);
    setSubmitting(true);
    try {
      await signIn("phone", { phone: sentTo, code: value });
    } catch (e) {
      setError(errorMessage(e, "الكود غلط أو انتهى، جرب تاني أو اطلب كود جديد"));
      setCode("");
      setSubmitting(false);
    }
  }

  if (step.kind === "phone") {
    return (
      <View style={styles.form}>
        <View>
          <AppText variant="title">ادخل برقم موبايلك</AppText>
          <AppText tone="muted">{checkout ? "سلتك محفوظة. هنبعتلك كود ونكمل الطلب." : "هنبعتلك كود من 6 أرقام في رسالة."}</AppText>
        </View>
        <TextField
          label="رقم الموبايل"
          placeholder="01xxxxxxxxx"
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          value={phone}
          onChangeText={setPhone}
          onSubmitEditing={requestCode}
        />
        <AppText variant="caption" tone="muted">
          هنبعتلك كود من 6 أرقام في رسالة. مفيش كلمة مرور.
        </AppText>
        {error ? <AppText tone="danger">{error}</AppText> : null}
        <Button label="ابعتلي الكود" loading={submitting} onPress={requestCode} />
      </View>
    );
  }

  return (
    <View style={styles.form}>
      <View>
        <AppText variant="title">اكتب الكود</AppText>
        <View style={styles.sentTo}>
          <AppText tone="muted">بعتناه على {step.phone}</AppText>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setError(null);
              setStep({ kind: "phone", sent: { phone: step.phone, sentAt: step.sentAt } });
            }}
            hitSlop={8}
            style={styles.link}>
            <AppText tone="primaryInk">غير الرقم</AppText>
          </Pressable>
        </View>
      </View>
      <TextField
        label="الكود"
        placeholder="------"
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        autoFocus
        value={code}
        onChangeText={(text) => {
          const digits = toLatinDigits(text).replace(/\D/g, "").slice(0, CODE_LENGTH);
          setError(null);
          setCode(digits);
          if (digits.length === CODE_LENGTH) void verify(step.phone, digits);
        }}
        style={styles.code}
      />
      {error ? <AppText tone="danger">{error}</AppText> : null}
      <Button label="دخول" loading={submitting} onPress={() => void verify(step.phone, code)} />
      {step.resent ? (
        <AppText variant="caption" tone="muted" style={styles.center}>
          بعتنا كود جديد
        </AppText>
      ) : null}
      <Resend sentAt={step.sentAt} disabled={submitting} onPress={() => void send(step.phone)} />
    </View>
  );
}

function Resend({ sentAt, disabled, onPress }: { sentAt: number; disabled: boolean; onPress: () => void }) {
  const now = useNow(1000);
  const left = Math.min(RESEND_AFTER_S, Math.max(0, RESEND_AFTER_S - Math.floor((now - sentAt) / 1000)));
  if (left > 0) {
    return (
      <AppText variant="caption" tone="muted" style={styles.center}>
        ابعت تاني بعد {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
      </AppText>
    );
  }
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled} style={[styles.link, styles.center]}>
      <AppText variant="caption" tone="primaryInk">
        ابعت الكود تاني
      </AppText>
    </Pressable>
  );
}

function NameForm() {
  const saveName = useMutation(api.users.setName);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    if (submitting) return;
    if (name.trim().length < 2) return setError("اكتب اسمك");
    setError(null);
    setSubmitting(true);
    try {
      await saveName({ name });
    } catch (e) {
      setError(errorMessage(e));
      setSubmitting(false);
    }
  }

  return (
    <View style={styles.form}>
      <View>
        <AppText variant="title">اسمك إيه؟</AppText>
        <AppText tone="muted">مرة واحدة بس، عشان المندوب يعرف يسأل عليك.</AppText>
      </View>
      <TextField
        label="الاسم"
        autoComplete="name"
        textContentType="name"
        autoFocus
        maxLength={50}
        value={name}
        onChangeText={setName}
        onSubmitEditing={submit}
      />
      {error ? <AppText tone="danger">{error}</AppText> : null}
      <Button label="كمل" loading={submitting} onPress={submit} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: space.md },
  sentTo: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: space.sm },
  link: { minHeight: 44, justifyContent: "center", paddingVertical: space.sm },
  center: { alignSelf: "center", textAlign: "center" },
  code: { textAlign: "center", writingDirection: "ltr", letterSpacing: 12, fontSize: 26, fontFamily: fonts.bold },
});
