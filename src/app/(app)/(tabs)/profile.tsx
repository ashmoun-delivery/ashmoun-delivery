import Ionicons from "@expo/vector-icons/Ionicons";
import { useConvexAuth, useQuery } from "convex/react";
import { router } from "expo-router";
import { Linking, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { api } from "@/convex/_generated/api";
import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { SUPPORT_WHATSAPP } from "@/constants";
import { useCart } from "@/lib/cart";
import { useSignOut } from "@/lib/push";
import { showToast } from "@/lib/toast";
import { card, colors, radius, space } from "@/theme";

export default function Profile() {
  const { isAuthenticated } = useConvexAuth();
  const me = useQuery(api.users.me, isAuthenticated ? {} : "skip");
  const addresses = useQuery(api.addresses.mine, isAuthenticated ? {} : "skip");
  const signOut = useSignOut();

  async function onSignOut() {
    try {
      await signOut();
    } catch {
      return showToast({ message: "مقدرناش نخرجك، جرب تاني", icon: "⚠️", tone: "error" });
    }
    useCart.getState().clear();
    showToast({ message: "خرجت من حسابك", icon: "👋" });
  }

  const help = (
    <View style={styles.group}>
      {SUPPORT_WHATSAPP ? (
        <Row
          icon="💬"
          title="كلمنا واتساب"
          subtitle="مشكلة في طلب؟ بنرد بسرعة"
          onPress={() => void Linking.openURL(`https://wa.me/${SUPPORT_WHATSAPP}`)}
        />
      ) : null}
      <Row icon="ℹ️" title="عن توصيل أشمون" onPress={() => router.push("/about")} />
    </View>
  );

  if (!isAuthenticated) {
    return (
      <ScrollView contentContainerStyle={styles.screen}>
        <View style={[styles.card, styles.guest]}>
          <AppText style={styles.guestIcon}>👤</AppText>
          <AppText variant="title">أهلاً بيك</AppText>
          <AppText tone="muted" style={styles.center}>
            سجل الدخول عشان تتابع طلباتك وتحفظ عناوينك.
          </AppText>
          <Button label="تسجيل الدخول" onPress={() => router.push("/sign-in")} style={styles.stretch} />
        </View>
        {help}
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <View style={[styles.card, styles.header]}>
        <View style={styles.avatar}>
          <AppText variant="title" tone="primaryInk">
            {me?.name.slice(0, 1)}
          </AppText>
        </View>
        <View style={styles.flex}>
          <AppText variant="subtitle">{me?.name}</AppText>
          <AppText variant="caption" tone="muted">
            {me?.phone}
          </AppText>
        </View>
      </View>

      <View style={styles.group}>
        <Row
          icon="📍"
          title="عناويني"
          subtitle={addresses?.length ? addresses.map((a) => a.label).join("، ") : undefined}
          onPress={() => router.push("/addresses")}
        />
        <Row icon="🧾" title="طلباتي" onPress={() => router.navigate("/orders")} />
      </View>
      {help}
      {me?.isAdmin ? (
        <View style={styles.group}>
          <Row icon="🛠️" title="لوحة التحكم" subtitle="بتظهر للأدمن بس" onPress={() => router.push("/admin")} />
        </View>
      ) : null}
      <View style={styles.group}>
        <Row icon="↩" title="تسجيل الخروج" danger onPress={() => void onSignOut()} />
      </View>
    </ScrollView>
  );
}

type RowProps = { icon: string; title: string; subtitle?: string; danger?: boolean; onPress: () => void };

function Row({ icon, title, subtitle, danger = false, onPress }: RowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={[styles.rowIcon, danger && styles.rowIconDanger]}>
        <AppText>{icon}</AppText>
      </View>
      <View style={styles.flex}>
        <AppText variant="subtitle" tone={danger ? "dangerInk" : "ink"}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" tone="muted" numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {danger ? null : <Ionicons name="chevron-back" size={18} color={colors.faint} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { padding: space.lg, gap: space.md },
  card: { ...card, padding: space.lg },
  flex: { flex: 1 },
  center: { textAlign: "center" },
  stretch: { alignSelf: "stretch" },
  guest: { alignItems: "center", gap: space.sm },
  guestIcon: { fontSize: 40, lineHeight: 56 },
  header: { flexDirection: "row", alignItems: "center", gap: space.md },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primarySoft,
  },
  group: { ...card, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 60, paddingHorizontal: space.lg, paddingVertical: space.sm },
  pressed: { backgroundColor: colors.background },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primarySoft,
  },
  rowIconDanger: { backgroundColor: colors.dangerSoft },
});
