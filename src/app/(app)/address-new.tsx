import { router, Stack } from "expo-router";
import { AddressForm } from "@/components/address-form";

export default function NewAddress() {
  return (
    <>
      <Stack.Screen options={{ title: "هنوصلك فين؟" }} />
      <AddressForm submitLabel="حفظ" onSaved={() => router.back()} />
    </>
  );
}
