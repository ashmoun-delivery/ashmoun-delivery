import { router, useLocalSearchParams } from "expo-router";
import { AddressForm } from "@/components/address-form";
import { showToast } from "@/lib/toast";

export default function NewAddress() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const checkout = from === "checkout";
  return (
    <AddressForm
      title={checkout ? "هنوصلك فين؟" : "عنوان جديد"}
      submitLabel={checkout ? "حفظ وكمل للطلب" : "حفظ"}
      onSaved={() => {
        router.back();
        if (!checkout) showToast({ message: "اتحفظ العنوان، هنوصل طلبك للعنوان ده", icon: "location" });
      }}
    />
  );
}
