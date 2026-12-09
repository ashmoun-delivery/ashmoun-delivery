import { ScrollView, StyleSheet } from "react-native";
import { Brand } from "@/components/brand";
import { SignInForm } from "@/components/sign-in-form";
import { space } from "@/theme";

export default function SignIn() {
  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Brand />
      <SignInForm />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.xl, paddingTop: 0, gap: space.lg },
});
