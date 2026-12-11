import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { AppText } from "@/components/app-text";
import { PhotoBox } from "@/components/photo-box";
import { Pill } from "@/components/pill";
import { SearchBox } from "@/components/search-box";
import { textMatches } from "@/lib/search";
import { colors, radius, space } from "@/theme";

export type Entry = { id: string; name: string; detail?: string; imageUrl?: string; note?: string | null; added?: boolean };

const MAX_RESULTS = 8;

type Props = { entries: Entry[]; placeholder: string; onPick: (id: string) => void; onClose: () => void };

export function EntryPicker({ entries, placeholder, onPick, onClose }: Props) {
  const [query, setQuery] = useState("");
  const results = entries.filter((e) => textMatches(`${e.name} ${e.detail ?? ""}`, query)).slice(0, MAX_RESULTS);
  return (
    <View style={styles.picker}>
      <View style={styles.top}>
        <View style={styles.grow}>
          <SearchBox value={query} onChangeText={setQuery} placeholder={placeholder} />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="اقفل البحث" onPress={onClose} hitSlop={8} style={styles.close}>
          <Ionicons name="close" size={22} color={colors.ink} />
        </Pressable>
      </View>
      {results.length === 0 ? (
        <AppText variant="caption" tone="muted">
          مفيش نتايج
        </AppText>
      ) : (
        results.map((entry) => (
          <Pressable
            key={entry.id}
            accessibilityRole="button"
            accessibilityState={{ disabled: entry.added }}
            disabled={entry.added}
            onPress={() => onPick(entry.id)}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
            <PhotoBox imageUrl={entry.imageUrl} size={36} />
            <View style={styles.grow}>
              <AppText numberOfLines={1}>{entry.name}</AppText>
              {entry.detail ? (
                <AppText variant="caption" tone="muted" numberOfLines={1}>
                  {entry.detail}
                </AppText>
              ) : null}
            </View>
            {entry.added ? <Pill label="مضاف" tone="muted" /> : entry.note ? <Pill label={entry.note} tone="muted" /> : null}
            {entry.added ? null : <Ionicons name="add-circle" size={24} color={colors.primary} />}
          </Pressable>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  picker: { gap: space.xs, padding: space.sm, borderRadius: radius.md, backgroundColor: colors.background },
  top: { flexDirection: "row", alignItems: "center", gap: space.xs },
  grow: { flex: 1 },
  close: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  row: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: space.sm, paddingHorizontal: space.xs },
  pressed: { opacity: 0.7 },
});
