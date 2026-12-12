import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { Sheet } from "@/components/sheet";
import { TextField } from "@/components/text-field";
import { useCart } from "@/lib/cart";

const MAX_NOTE = 300;
const SHOW_COUNT_FROM = 250;

const done = () => router.dismissTo("/checkout");

export default function CheckoutNote() {
  const note = useCart((s) => s.note);
  const setNote = useCart((s) => s.setNote);

  return (
    <Sheet footer={<Button label="تم" onPress={done} />}>
      <View>
        <TextField
          label="ملاحظة للتوصيل (اختياري)"
          placeholder="مثلاً: اتصل قبل ما توصل، أو سيبه عند الباب"
          value={note}
          onChangeText={setNote}
          maxLength={MAX_NOTE}
          autoFocus
          multiline
          returnKeyType="done"
          blurOnSubmit
          onSubmitEditing={done}
          style={styles.input}
        />
        {note.length >= SHOW_COUNT_FROM ? (
          <AppText variant="caption" tone={note.length >= MAX_NOTE ? "danger" : "muted"} style={styles.count}>
            {note.length}/{MAX_NOTE}
          </AppText>
        ) : null}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  input: { height: 120 },
  count: { position: "absolute", alignSelf: "flex-end" },
});
