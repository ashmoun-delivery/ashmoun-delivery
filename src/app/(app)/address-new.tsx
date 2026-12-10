import { router, Stack } from "expo-router";
import { AddressForm } from "@/components/address-form";
import { toAddress } from "@/lib/address";
import { showToast } from "@/lib/toast";

export default function NewAddress() {
  return (
    <>
      <Stack.Screen options={{ title: "هنوصلك فين؟" }} />
      <AddressForm
        submitLabel="حفظ"
        onSaved={(label) => {
          router.back();
          showToast({ message: `اتحفظ العنوان، هنوصل طلبك ${toAddress(label)}`, icon: "location" });
        }}
      />
    </>
  );
}
