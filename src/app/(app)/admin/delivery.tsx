import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { api } from "@/convex/_generated/api";
import { adminPage } from "@/components/admin-grid";
import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { ToggleRow } from "@/components/toggle-row";
import { DELIVERY_AREA } from "@/constants";
import { errorMessage } from "@/lib/errors";
import { cleanNumber } from "@/lib/number-input";
import { card, colors, fonts, radius, space } from "@/theme";

export default function DeliverySettings() {
  const delivery = useQuery(api.delivery.get);
  if (delivery === undefined) return <ActivityIndicator style={styles.loading} color={colors.primary} />;
  return (
    <ScrollView contentContainerStyle={[styles.content, adminPage]}>
      <AppText tone="muted">{DELIVERY_AREA}. رسوم التوصيل بتتحسب على الطلبات الجديدة بس.</AppText>
      <Settings key={`${delivery.fee}-${delivery.paused}`} fee={delivery.fee} paused={delivery.paused} />
    </ScrollView>
  );
}

function Settings({ fee, paused }: { fee: number; paused: boolean }) {
  const update = useMutation(api.delivery.update);
  const [draft, setDraft] = useState(String(fee));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const parsed = Number(draft);
  const changed = draft !== "" && Number.isFinite(parsed) && parsed !== fee;

  async function save(change: { fee: number } | { paused: boolean }) {
    setError(null);
    setSaving(true);
    try {
      await update(change);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={[styles.card, paused && styles.off]}>
      <ToggleRow
        label={paused ? "التوصيل واقف، محدش يقدر يطلب" : "التوصيل شغال"}
        value={!paused}
        onValueChange={(on) => void save({ paused: !on })}
      />
      <View style={styles.row}>
        <AppText variant="subtitle" style={styles.flex}>
          رسوم التوصيل
        </AppText>
        <TextInput
          accessibilityLabel="رسوم التوصيل"
          keyboardType="number-pad"
          value={draft}
          onChangeText={(text) => setDraft(cleanNumber(text))}
          returnKeyType="done"
          onSubmitEditing={() => {
            if (changed) void save({ fee: parsed });
          }}
          style={styles.input}
        />
        <AppText tone="muted">ج.م</AppText>
      </View>
      {changed ? <Button kind="secondary" label="حفظ الرسوم" loading={saving} onPress={() => void save({ fee: parsed })} /> : null}
      {error ? <AppText tone="danger">{error}</AppText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: space.xxl },
  content: { padding: space.lg, gap: space.md },
  card: { ...card, gap: space.md, padding: space.lg, maxWidth: 520 },
  off: { borderStyle: "dashed", backgroundColor: colors.background },
  row: { flexDirection: "row", alignItems: "center", gap: space.sm },
  flex: { flex: 1 },
  input: {
    width: 80,
    minHeight: 44,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: space.md,
    fontFamily: fonts.semibold,
    fontSize: 16,
    color: colors.ink,
    textAlign: "center",
  },
});
