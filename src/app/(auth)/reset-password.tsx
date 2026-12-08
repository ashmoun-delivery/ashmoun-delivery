import { useAuthActions } from "@convex-dev/auth/react";
import { router } from "expo-router";
import { useState } from "react";
import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { FormScreen } from "@/components/form-screen";
import { TextField } from "@/components/text-field";
import { errorMessage } from "@/lib/errors";
import { useAuthReset } from "@/lib/authResetStore";

export default function ResetPassword() {
  const { signIn } = useAuthActions();
  const { phone, otp, reset } = useAuthReset();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleReset() {
    if (!phone || !otp) return setError("جلسة إعادة التعيين غير صالحة، يرجى البدء من جديد");
    if (newPassword.length < 8) return setError("يجب أن تكون كلمة المرور 8 أحرف أو أرقام على الأقل");
    if (newPassword !== confirmPassword) return setError("كلمة المرور وتأكيدها غير متطابقين");
    setError(null);
    setSubmitting(true);
    try {
      await signIn("password", {
        flow: "reset-verification",
        phone,
        email: phone,
        code: otp,
        newPassword,
      });
      reset();
      router.replace("/");
    } catch (e) {
      setError(errorMessage(e, "الرمز غير صحيح أو منتهي الصلاحية، يرجى المحاولة مرة أخرى"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <FormScreen footer={<Button label="تعيين كلمة المرور" loading={submitting} onPress={handleReset} />}>
      <AppText tone="muted">أدخل كلمة المرور الجديدة وتأكيدها.</AppText>
      <TextField
        label="كلمة المرور الجديدة"
        placeholder="••••••••"
        secureTextEntry
        autoComplete="new-password"
        maxLength={128}
        value={newPassword}
        onChangeText={setNewPassword}
      />
      <TextField
        label="تأكيد كلمة المرور"
        placeholder="••••••••"
        secureTextEntry
        autoComplete="new-password"
        maxLength={128}
        value={confirmPassword}
        onChangeText={setConfirmPassword}
      />
      {error ? <AppText tone="danger">{error}</AppText> : null}
    </FormScreen>
  );
}
