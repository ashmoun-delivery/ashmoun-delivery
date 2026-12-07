import { useAction } from "convex/react";
import { router } from "expo-router";
import { useState } from "react";
import { normalizePhone } from "@/convex/lib/phone";
import { api } from "@/convex/_generated/api";
import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { FormScreen } from "@/components/form-screen";
import { TextField } from "@/components/text-field";
import { errorMessage } from "@/lib/errors";
import { useAuthReset } from "@/lib/authResetStore";

export default function ForgotPassword() {
  const requestOtp = useAction(api.authReset.requestOtp);
  const { setPhone, setStep } = useAuthReset();
  const [phone, setPhoneLocal] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSend() {
    const normalized = normalizePhone(phone);
    if (!normalized) return setError("رقم الجوال غير صحيح");
    setError(null);
    setSubmitting(true);
    try {
      await requestOtp({ phone: normalized });
      setPhone(normalized);
      setStep("otp");
      router.replace("/verify-otp");
    } catch (e) {
      setError(errorMessage(e, "فشل إرسال رمز التحقّق، يرجى المحاولة مرة أخرى"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <FormScreen footer={<Button label="إرسال رمز التحقّق" loading={submitting} onPress={handleSend} />}>
      <AppText tone="muted">أدخل رقم جوالك المسجل وسنرسل لك رمزًا مكوّنًا من 6 أرقام عبر الواتساب.</AppText>
      <TextField
        label="رقم الجوال"
        placeholder="01xxxxxxxxx"
        keyboardType="phone-pad"
        value={phone}
        onChangeText={setPhoneLocal}
      />
      {error ? <AppText tone="danger">{error}</AppText> : null}
    </FormScreen>
  );
}
