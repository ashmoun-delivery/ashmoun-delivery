import { Modal, Pressable, StyleSheet, View } from "react-native";
import { colors, radius, space } from "@/theme";
import { AppText } from "./app-text";
import { Button } from "./button";

type Props = {
  visible: boolean;
  onDismiss: () => void;
  paused?: boolean;
};

// Red-background popup shown when the shop is closed/paused and the customer
// tries to add an item to the cart.
export function ShopClosedAlert({ visible, onDismiss, paused }: Props) {
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onDismiss}>
      <View style={styles.backdrop}>
        <Pressable style={styles.dismiss} onPress={onDismiss} accessibilityLabel="إغلاق" />
        <View style={styles.card} onStartShouldSetResponder={() => true}>
          <AppText variant="title" style={styles.title}>
            المحل مغلق
          </AppText>
          <AppText variant="body" tone="muted" style={styles.message}>
            {paused
              ? "المحل متوقف عن استقبال الطلبات مؤقتًا، لا يمكن إضافة أصناف إلى السلة الآن."
              : "المحل مغلق حاليًا، لا يمكن إضافة أصناف إلى السلة."}
          </AppText>
          <View style={styles.actions}>
            <Button kind="outlined" label="حسنًا" onPress={onDismiss} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(31,26,23,0.45)",
    padding: space.xl,
  },
  dismiss: StyleSheet.absoluteFill,
  card: {
    width: "100%",
    maxWidth: 400,
    gap: space.md,
    padding: space.xl,
    borderRadius: radius.lg,
    backgroundColor: colors.dangerSoft,
  },
  title: { textAlign: "center", color: colors.dangerInk },
  message: { textAlign: "center", color: colors.dangerInk },
  actions: { gap: space.sm, marginTop: space.sm },
});
