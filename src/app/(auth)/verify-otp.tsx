import { useAuthActions } from "@convex-dev/auth/react";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { toLatinDigits } from "@/convex/lib/phone";
import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { FormScreen } from "@/components/form-screen";
import { TextField } from "@/components/text-field";
import { errorMessage } from "@/lib/errors";
import { useAuthReset } from "@/lib/authResetStore";

const COUNTDOWN_SECONDS = 60;

export default function VerifyOtp() {
  const { signIn } = useAuthActions();
  const { phone, setOtp, setStep } = useAuthReset();
  const [otp, setOtpLocal] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(COUNTDOWN_SECONDS);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (secondsLeft > 0) {
      timerRef.current = setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [secondsLeft]);

  const canResend = secondsLeft <= 0;

  const handleResend = useCallback(async () => {
    if (!phone) return;
    setError(null);
    setSubmitting(true);
    try {
      await signIn("password", { flow: "reset", phone, email: phone });
      setSecondsLeft(COUNTDOWN_SECONDS);
    } catch (e) {
      setError(errorMessage(e, "فشل إعادة إرسال الرمز"));
    } finally {
      setSubmitting(false);
    }
  }, [phone, signIn]);

  function handleContinue() {
    const digits = toLatinDigits(otp).replace(/\D/g, "").slice(0, 6);
    if (digits.length !== 6) return setError("الرجاء إدخال رمز مكوّن من 6 أرقام");
    setError(null);
    setOtp(digits);
    setStep("password");
    router.replace("/reset-password");
  }

  return (
    <FormScreen>
      <AppText tone="muted">أدخل الرمز المكوّن من 6 أرقام الذي أرسلناه إلى {phone}</AppText>
      <TextField
        label="رمز التحقّق"
        placeholder="000000"
        keyboardType="number-pad"
        autoComplete="one-time-code"
        maxLength={6}
        value={otp}
        onChangeText={(text) => setOtpLocal(toLatinDigits(text).replace(/\D/g, "").slice(0, 6))}
      />
      {error ? <AppText tone="danger">{error}</AppText> : null}
      <AppText tone="muted">
        يمكن إعادة الإرسال بعد {secondsLeft} ثانية
      </AppText>
      <Button
        label={canResend ? "إعادة إرسال الرمز" : `إعادة الإرسال (${secondsLeft}s)`}
        loading={submitting}
        onPress={handleResend}
        disabled={!canResend || submitting}
        kind="outlined"
      />
      <Button label="المتابعة" onPress={handleContinue} />
    </FormScreen>
  );
}
