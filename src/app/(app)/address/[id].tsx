import { useMutation, useQuery } from "convex/react";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, StyleSheet } from "react-native";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { AddressForm } from "@/components/address-form";
import { Unavailable } from "@/components/unavailable";
import { errorMessage } from "@/lib/errors";
import { showToast } from "@/lib/toast";
import { colors, space } from "@/theme";

export default function EditAddress() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const addresses = useQuery(api.addresses.mine);
  const remove = useMutation(api.addresses.remove);
  const restore = useMutation(api.addresses.restore);
  const address = addresses?.find((a) => a._id === id);

  async function onDelete({ _id, _creationTime, userId, ...fields }: Doc<"addresses">) {
    router.back();
    try {
      await remove({ addressId: _id });
    } catch (e) {
      return showToast({ message: errorMessage(e), icon: "alert-circle", tone: "error" });
    }
    showToast({
      message: `اتمسح عنوان "${fields.label}"`,
      icon: "trash",
      action: {
        label: "تراجع",
        onPress: () =>
          void restore(fields).catch((e: unknown) => showToast({ message: errorMessage(e), icon: "alert-circle", tone: "error" })),
      },
    });
  }

  if (addresses === undefined) return <ActivityIndicator style={styles.loading} color={colors.primary} />;
  if (address === undefined) return <Unavailable message="العنوان ده مش موجود" />;
  return (
    <>
      <Stack.Screen options={{ title: "تعديل العنوان" }} />
      <AddressForm
        key={address._id}
        address={address}
        submitLabel="حفظ"
        onSaved={() => {
          router.back();
          showToast({ message: "اتعدل العنوان", icon: "pencil" });
        }}
        onDelete={() => void onDelete(address)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: space.xxl },
});
