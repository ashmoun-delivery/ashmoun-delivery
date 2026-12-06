import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { FormScreen } from "@/components/form-screen";
import { SpecialOrderInput, type SpecialOrderImage } from "@/components/special-order-input";
import { useSpecialOrder } from "@/lib/special-order";
import { colors, fonts, space } from "@/theme";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { router } from "expo-router";

const MAX_DESCRIPTION = 500;

export default function SpecialOrder() {
  const setDraft = useSpecialOrder((s) => s.setDraft);
  const [description, setDescription] = useState("");
  const [image, setImage] = useState<SpecialOrderImage>(null);
  const [error, setError] = useState<string | null>(null);

  function next() {
    const trimmed = description.trim();
    if (trimmed.length === 0 && !image) {
      return setError("الرجاء كتابة ما تحتاجه أو إرفاق صورة");
    }
    if (trimmed.length > MAX_DESCRIPTION) {
      return setError(`يجب أن يكون الوصف أقل من ${MAX_DESCRIPTION} حرفًا`);
    }
    setError(null);
    setDraft({
      description: trimmed,
      imageUri: image?.uri ?? null,
      imageBase64: image?.base64 ?? null,
      imageMimeType: image?.mimeType ?? null,
    });
    router.push({ pathname: "/checkout", params: { special: "1" } });
  }

  return (
    <FormScreen
      footer={
        <>
          {error ? <AppText tone="danger">{error}</AppText> : null}
          <Button
            label="متابعة"
            disabled={!description.trim() && !image}
            onPress={next}
          />
        </>
      }>
      <View style={styles.header}>
        <AppText variant="display" style={styles.title}>
          طلب خاص
        </AppText>
        <AppText style={styles.hint}>
          اكتب ما تريد، أو أرسل صورة، أو التقط صورة — وسنتواصل معك لتأكيد التفاصيل.
        </AppText>
      </View>
      <SpecialOrderInput
        description={description}
        onChangeDescription={setDescription}
        image={image}
        onChangeImage={setImage}
        maxLength={MAX_DESCRIPTION}
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  header: { gap: space.xs },
  title: { fontFamily: fonts.black, color: colors.ink },
  hint: { fontSize: 14, color: colors.muted, lineHeight: 22 },
});
