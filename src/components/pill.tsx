import { StyleSheet, View } from "react-native";
import { colors, fonts, radius, space } from "@/theme";
import { AppText } from "./app-text";

const tones = {
  success: { ink: colors.successInk, background: colors.successSoft },
  danger: { ink: colors.dangerInk, background: colors.dangerSoft },
  warning: { ink: colors.warningInk, background: colors.warningSoft },
  primary: { ink: colors.primaryInk, background: colors.primarySoft },
  muted: { ink: colors.mutedInk, background: colors.border },
} as const;

export type PillTone = keyof typeof tones;

/** `onSurface` puts the pill on white, for photos and tinted backgrounds. */
export function Pill({ label, tone, onSurface = false }: { label: string; tone: PillTone; onSurface?: boolean }) {
  const { ink, background } = tones[tone];
  return (
    <View style={[styles.pill, { backgroundColor: onSurface ? colors.surface : background }]}>
      <AppText variant="caption" numberOfLines={1} style={[styles.label, { color: ink }]}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { paddingHorizontal: space.sm + 2, paddingVertical: 2, borderRadius: radius.pill, alignSelf: "flex-start" },
  label: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 20 },
});
