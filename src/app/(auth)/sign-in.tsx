import { Brand } from "@/components/brand";
import { FormScreen } from "@/components/form-screen";
import { SignInForm } from "@/components/sign-in-form";

export default function SignIn() {
  return (
    <FormScreen>
      <Brand />
      <SignInForm />
    </FormScreen>
  );
}
