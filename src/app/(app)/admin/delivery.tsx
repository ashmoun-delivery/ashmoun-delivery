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
      <AppText tone="muted">
        {DELIVERY_AREA}. الرسوم والوقت بيتحسبوا على الطلبات الجديدة بس. الطلب من أكتر من محل بيدفع رسوم التوصيل + رسوم كل محل
        زيادة. الوقت المتوقع للعميل = وقت تحضير أبطأ محل + وقت التوصيل، من لحظة تأكيد الطلب.
      </AppText>
      <Settings {...delivery} />
    </ScrollView>
  );
}

type Change = { fee: number } | { extraShopFee: number } | { minutes: number } | { paused: boolean };

type SettingsProps = { fee: number; extraShopFee: number; minutes: number; paused: boolean };

function Settings({ fee, extraShopFee, minutes, paused }: SettingsProps) {
  const update = useMutation(api.delivery.update);
  const [error, setError] = useState<string | null>(null);

  async function save(change: Change) {
    setError(null);
    try {
      await update(change);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <View style={[styles.card, paused && styles.off]}>
      <ToggleRow
        label={paused ? "التوصيل واقف، محدش يقدر يطلب" : "التوصيل شغال"}
        value={!paused}
        onValueChange={(on) => void save({ paused: !on })}
      />
      <NumberSetting key={`fee-${fee}`} label="رسوم التوصيل" unit="ج.م" value={fee} onSave={(next) => save({ fee: next })} />
      <NumberSetting
        key={`extra-${extraShopFee}`}
        label="رسوم كل محل زيادة"
        unit="ج.م"
        value={extraShopFee}
        onSave={(next) => save({ extraShopFee: next })}
      />
      <NumberSetting
        key={`minutes-${minutes}`}
        label="وقت التوصيل"
        unit="دقيقة"
        value={minutes}
        onSave={(next) => save({ minutes: next })}
      />
      {error ? <AppText tone="danger">{error}</AppText> : null}
    </View>
  );
}

type NumberSettingProps = { label: string; unit: string; value: number; onSave: (next: number) => Promise<void> };

function NumberSetting({ label, unit, value, onSave }: NumberSettingProps) {
  const [draft, setDraft] = useState(String(value));
  const [saving, setSaving] = useState(false);
  const parsed = Number(draft);
  const changed = draft !== "" && Number.isFinite(parsed) && parsed !== value;

  async function save() {
    if (!changed || saving) return;
    setSaving(true);
    await onSave(parsed);
    setSaving(false);
  }

  return (
    <>
      <View style={styles.row}>
        <AppText variant="subtitle" style={styles.flex}>
          {label}
        </AppText>
        <TextInput
          accessibilityLabel={label}
          keyboardType="number-pad"
          value={draft}
          onChangeText={(text) => setDraft(cleanNumber(text))}
          returnKeyType="done"
          onSubmitEditing={() => void save()}
          style={styles.input}
        />
        <AppText tone="muted" style={styles.unit}>
          {unit}
        </AppText>
      </View>
      {changed ? <Button kind="secondary" label={`حفظ ${label}`} loading={saving} onPress={() => void save()} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: space.xxl },
  content: { padding: space.lg, gap: space.md },
  card: { ...card, gap: space.md, padding: space.lg, maxWidth: 520 },
  off: { borderStyle: "dashed", backgroundColor: colors.background },
  row: { flexDirection: "row", alignItems: "center", gap: space.sm },
  flex: { flex: 1 },
  unit: { minWidth: 40 },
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
