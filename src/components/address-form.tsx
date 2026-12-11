import Ionicons from "@expo/vector-icons/Ionicons";
import { useMutation } from "convex/react";
import * as Location from "expo-location";
import { useState } from "react";
import { Keyboard, Pressable, StyleSheet, View } from "react-native";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { DELIVERY_AREA } from "@/constants";
import { errorMessage } from "@/lib/errors";
import { colors, radius, space } from "@/theme";
import { AppText } from "./app-text";
import { Button } from "./button";
import { canPickOnMap, PinPicker, PinPreview, type Point } from "./pin-map";
import { Sheet } from "./sheet";
import { TextField } from "./text-field";

type LocationState =
  | { kind: "none" }
  | { kind: "locating" }
  | { kind: "saved"; point: Point; refreshFailed: boolean }
  | { kind: "set"; point: Point; accuracy: number | null }
  | { kind: "denied" };

type Props = {
  title: string;
  address?: Doc<"addresses">;
  submitLabel: string;
  onSaved: () => void;
  onDelete?: () => void;
};

export function AddressForm({ title, address, submitLabel, onSaved, onDelete }: Props) {
  const create = useMutation(api.addresses.create);
  const update = useMutation(api.addresses.update);
  const [street, setStreet] = useState(address?.street ?? "");
  const [location, setLocation] = useState<LocationState>(
    address?.location ? { kind: "saved", point: address.location, refreshFailed: false } : { kind: "none" },
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [picking, setPicking] = useState(false);
  const pick = () => {
    Keyboard.dismiss();
    setPicking(true);
  };
  const point = location.kind === "saved" || location.kind === "set" ? location.point : undefined;

  async function locate() {
    const failed: LocationState = address?.location
      ? { kind: "saved", point: address.location, refreshFailed: true }
      : { kind: "denied" };
    setLocation({ kind: "locating" });
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return setLocation(failed);
      const { coords } = await Location.getCurrentPositionAsync({});
      setLocation({
        kind: "set",
        point: { lat: coords.latitude, lng: coords.longitude },
        accuracy: coords.accuracy === null ? null : Math.round(coords.accuracy),
      });
    } catch {
      setLocation(failed);
    }
  }

  async function save() {
    if (street.trim().length < 3) return setError("اكتب العنوان");
    setError(null);
    setSaving(true);
    const fields = { street, location: location.kind === "set" ? location.point : undefined };
    try {
      if (address) await update({ addressId: address._id, ...fields });
      else await create(fields);
      onSaved();
    } catch (e) {
      setError(errorMessage(e));
      setSaving(false);
    }
  }

  return (
    <Sheet
      footer={
        <>
          {error ? <AppText tone="danger">{error}</AppText> : null}
          <Button label={submitLabel} loading={saving} onPress={save} />
          {onDelete ? (
            <Pressable accessibilityRole="button" onPress={onDelete} disabled={saving} style={styles.delete}>
              <AppText variant="caption" tone="dangerInk">
                مسح العنوان
              </AppText>
            </Pressable>
          ) : null}
        </>
      }>
      <View>
        <AppText variant="title">{title}</AppText>
        <AppText tone="muted">{DELIVERY_AREA}</AppText>
      </View>
      <TextField
        label="العنوان"
        placeholder="مثلاً: آخر شارع المدرسة، قدام جامع النور، الدور التاني"
        value={street}
        onChangeText={(text) => {
          setStreet(text);
          setError(null);
        }}
        maxLength={300}
        multiline
        style={styles.multiline}
      />
      {!canPickOnMap ? (
        <LocationButton state={location} onPress={() => void locate()} />
      ) : point ? (
        <PinPreview point={point} onPress={pick} />
      ) : (
        <MapButton onPress={pick} />
      )}
      {picking ? (
        <PinPicker
          initial={point}
          onClose={() => setPicking(false)}
          onConfirm={(picked) => {
            setLocation({ kind: "set", point: picked, accuracy: null });
            setPicking(false);
          }}
        />
      ) : null}
    </Sheet>
  );
}

function MapButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.locate, styles.locateIdle, pressed && styles.pressed]}>
      <Ionicons name="map" size={24} color={colors.primary} />
      <View style={styles.locateText}>
        <AppText variant="subtitle" tone="primaryInk">
          حدد مكانك على الخريطة
        </AppText>
        <AppText variant="caption" tone="muted">
          عشان المندوب يوصلك أسرع
        </AppText>
      </View>
      <Ionicons name="chevron-back" size={18} color={colors.primary} />
    </Pressable>
  );
}

function LocationButton({ state, onPress }: { state: LocationState; onPress: () => void }) {
  if (state.kind === "saved" || state.kind === "set") {
    return (
      <View style={[styles.locate, styles.locateDone]}>
        <Ionicons name="checkmark-circle" size={24} color={colors.successInk} />
        <View style={styles.locateText}>
          <AppText variant="subtitle" tone="successInk">
            {state.kind === "saved" ? "المكان محفوظ" : "تم تحديد مكانك"}
          </AppText>
          {state.kind === "set" && state.accuracy !== null ? (
            <AppText variant="caption" tone="successInk">
              دقة {state.accuracy} متر
            </AppText>
          ) : null}
          {state.kind === "saved" && state.refreshFailed ? (
            <AppText variant="caption" tone="successInk">
              مقدرناش نحدّث المكان، القديم لسه محفوظ
            </AppText>
          ) : null}
        </View>
        <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8} style={styles.again}>
          <AppText variant="caption" tone="successInk">
            {state.kind === "saved" ? "تحديث" : "إعادة"}
          </AppText>
        </Pressable>
      </View>
    );
  }
  const denied = state.kind === "denied";
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={state.kind === "locating"}
      style={[styles.locate, denied ? styles.locateDenied : styles.locateIdle]}>
      <Ionicons name="location" size={24} color={denied ? colors.muted : colors.primary} />
      <View style={styles.locateText}>
        <AppText variant="subtitle" tone={denied ? "ink" : "primaryInk"}>
          {denied ? "مقدرناش نوصل لمكانك" : "ابعت مكاني للمندوب"}
        </AppText>
        <AppText variant="caption" tone="muted">
          {state.kind === "locating"
            ? "بنحدد مكانك..."
            : denied
              ? "مش مشكلة، وصف العنوان كفاية."
              : "لو أنت واقف عند العنوان دلوقتي"}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  multiline: { minHeight: 80, paddingVertical: space.md, textAlignVertical: "top" },
  locate: { flexDirection: "row", alignItems: "center", gap: space.md, padding: space.lg, borderRadius: radius.md },
  locateIdle: { borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.primary, backgroundColor: colors.surface },
  locateDone: { backgroundColor: colors.successSoft },
  locateDenied: { backgroundColor: colors.border },
  locateText: { flex: 1 },
  again: { minHeight: 44, justifyContent: "center", paddingHorizontal: space.sm },
  pressed: { opacity: 0.6 },
  delete: { minHeight: 44, alignItems: "center", justifyContent: "center" },
});
