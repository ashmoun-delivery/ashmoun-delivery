import { useMutation, useQuery } from "convex/react";
import { Link, router, useLocalSearchParams } from "expo-router";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { GoogleButton } from "@/components/google-button";
import { confirm } from "@/lib/confirm";
import { errorMessage } from "@/lib/errors";
import { useSignOut } from "@/lib/push";
import { ScreenHeader } from "@/components/screen-header";
import { colors, formatPrice, radius, space } from "@/theme";

type LinkNotice = { tone: "success" | "danger"; text: string };

function providerLabel(providers: string[]) {
  const hasGoogle = providers.includes("google");
  const hasPassword = providers.includes("password");
  if (hasGoogle && hasPassword) return "Google + رقم الجوال";
  if (hasGoogle) return "Google";
  if (hasPassword) return "رقم الجوال";
  return "حساب";
}

function linkNoticeFor(result: string): LinkNotice | null {
  switch (result) {
    case "success":
      return { tone: "success", text: "تم ربط حساب Google بنجاح." };
    case "cancelled":
      return null;
    case "expired":
      return { tone: "danger", text: "انتهت صلاحية طلب الربط. حاول مرة أخرى." };
    case "already_linked":
      return { tone: "danger", text: "حساب Google هذا مرتبط بحساب آخر بالفعل." };
    case "invalid_token":
      return { tone: "danger", text: "تعذّر التحقق من حساب Google. حاول مرة أخرى." };
    case "exchange_failed":
      return { tone: "danger", text: "تعذّر إكمال الربط مع Google. حاول مرة أخرى." };
    case "config":
      return { tone: "danger", text: "إعداد Google غير مكتمل على الخادم." };
    default:
      return { tone: "danger", text: "تعذّر ربط حساب Google. حاول مرة أخرى." };
  }
}

export default function Profile() {
  const me = useQuery(api.users.me);
  const addresses = useQuery(api.addresses.mine);
  const setDefault = useMutation(api.addresses.setDefault);
  const remove = useMutation(api.addresses.remove);
  const createLinkTicket = useMutation(api.users.createGoogleLinkTicket);
  const signOut = useSignOut();
  const { googleLink } = useLocalSearchParams<{ googleLink?: string }>();
  const [error, setError] = useState<string | null>(null);
  const [nativeNotice, setNativeNotice] = useState<LinkNotice | null>(null);
  const [linking, setLinking] = useState(false);
  const sortedAddresses = [...(addresses ?? [])].sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
  // Web linking redirects back with `?googleLink=`; the native flow returns it
  // directly from the in-app browser, so keep that result in state.
  const linkNotice = nativeNotice ?? (googleLink ? linkNoticeFor(String(googleLink)) : null);

  async function run(action: () => Promise<unknown>) {
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function onRemove(addressId: Id<"addresses">, label: string) {
    const sure = await confirm({ title: "حذف العنوان؟", message: `سيتم حذف عنوان "${label}".`, confirmLabel: "حذف" });
    if (sure) await run(() => remove({ addressId }));
  }

  function onAddAddress() {
    if (me === null) {
      if (Platform.OS === "web") {
        setError("يرجى تسجيل الدخول أولًا لإضافة عنوان.");
      } else {
        Alert.alert("سجّل الدخول أولًا", "يرجى تسجيل الدخول لإضافة عنوان.");
      }
      return;
    }
    setError(null);
    router.push({ pathname: "/select-location", params: { from: "/profile" } });
  }

  async function onLinkGoogle() {
    if (linking) return;
    setError(null);
    setNativeNotice(null);
    setLinking(true);
    try {
      const site = process.env.EXPO_PUBLIC_CONVEX_SITE_URL;
      if (!site) throw new Error("EXPO_PUBLIC_CONVEX_SITE_URL is not configured");
      const redirectTo =
        Platform.OS === "web" ? `${window.location.origin}/profile` : Linking.createURL("/profile");
      const { token } = await createLinkTicket({ redirectTo });
      const startUrl = `${site.replace(/\/+$/, "")}/google/link/start?ticket=${encodeURIComponent(token)}`;

      if (Platform.OS === "web") {
        // A full-page redirect; the app shows the result from `?googleLink=`.
        window.location.assign(startUrl);
        return;
      }

      const result = await WebBrowser.openAuthSessionAsync(startUrl, redirectTo);
      if (result.type === "success") {
        const status = new URL(result.url).searchParams.get("googleLink") ?? "";
        setNativeNotice(linkNoticeFor(status));
      }
      setLinking(false);
    } catch (e) {
      setError(errorMessage(e, "تعذّر بدء ربط حساب Google، حاول مرة أخرى"));
      setLinking(false);
    }
  }

  if (me === undefined) {
    return (
      <ScrollView contentContainerStyle={styles.screen}>
        <ActivityIndicator style={styles.loading} color={colors.primary} />
      </ScrollView>
    );
  }

  const linkedGoogle = me !== null && me.providers.includes("google");

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <ScreenHeader title="حسابي" showBack={true} backHref="/" />
      {me === null ? (
        <View style={styles.card}>
          <AppText variant="title">مرحبًا بك 👋</AppText>
          <AppText tone="muted">سجّل الدخول لحفظ عناوينك ومتابعة طلباتك.</AppText>
          <View style={styles.actions}>
            <Link href="/sign-in" asChild>
              <Button kind="primary" label="تسجيل الدخول" style={styles.grow} />
            </Link>
            <Link href="/register" asChild>
              <Button kind="secondary" label="حساب جديد" style={styles.grow} />
            </Link>
          </View>
        </View>
      ) : (
        <View style={styles.card}>
          <View style={styles.identity}>
            {me.image ? (
              <Image
                source={{ uri: me.image }}
                style={styles.avatar}
                accessibilityLabel={me.name || "صورة الحساب"}
              />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <AppText variant="title" tone="primary">
                  {(me.name.trim().charAt(0) || "؟").toUpperCase()}
                </AppText>
              </View>
            )}
            <View style={styles.identityText}>
              <AppText variant="title">{me.name || "حسابي"}</AppText>
              {me.email ? (
                <AppText tone="muted" style={styles.ltr}>
                  {me.email}
                </AppText>
              ) : null}
              {me.phone ? (
                <AppText tone="muted" style={styles.ltr}>
                  {me.phone}
                </AppText>
              ) : null}
              <View style={styles.pills}>
                <View style={styles.providerPill}>
                  <AppText variant="caption" style={styles.providerText}>
                    {providerLabel(me.providers)}
                  </AppText>
                </View>
                {me.emailVerified ? (
                  <AppText variant="caption" tone="successInk">
                    البريد موثّق ✓
                  </AppText>
                ) : null}
              </View>
            </View>
          </View>
        </View>
      )}

      {linkNotice ? <AppText tone={linkNotice.tone}>{linkNotice.text}</AppText> : null}

      {me !== null ? (
        linkedGoogle ? (
          <View style={styles.card}>
            <AppText variant="subtitle">حساب Google</AppText>
            <AppText tone="successInk">✓ Google مرتبط بهذا الحساب</AppText>
          </View>
        ) : (
          <View style={styles.card}>
            <AppText variant="subtitle">ربط حساب Google</AppText>
            <AppText tone="muted">اربط Google لتسجيل الدخول لاحقًا بضغطة واحدة. لن تتغيّر بياناتك الحالية.</AppText>
            <GoogleButton onPress={() => void onLinkGoogle()} loading={linking} />
          </View>
        )
      ) : null}

      {me !== null ? (
        <>
          <View style={styles.sectionRow}>
            <AppText variant="subtitle">عناويني</AppText>
            <Pressable
              accessibilityRole="button"
              onPress={onAddAddress}
              hitSlop={8}
              style={styles.link}>
              <AppText variant="caption" tone="primaryInk">
                + أضف عنوان
              </AppText>
            </Pressable>
          </View>
          {sortedAddresses.map((address) => (
            <View key={address._id} style={[styles.card, address.isDefault && styles.defaultCard]}>
              <View style={styles.sectionRow}>
                <AppText variant="subtitle">
                  {address.zoneName}
                </AppText>
                {address.isDefault ? (
                  <View style={styles.defaultPill}>
                    <AppText variant="caption" style={styles.defaultPillText}>
                      العنوان الأساسي
                    </AppText>
                  </View>
                ) : null}
              </View>
              <AppText tone="muted">
                {address.street}
                {address.landmark ? ` · ${address.landmark}` : ""}
              </AppText>
              <AppText variant="caption" tone={address.zoneActive ? "muted" : "danger"}>
                {address.zoneActive ? `توصيل ${formatPrice(address.deliveryFee)}` : "التوصيل متوقف في هذه المنطقة حاليًا"}
              </AppText>
              <View style={styles.actions}>
                {address.isDefault ? null : (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void run(() => setDefault({ addressId: address._id }))}
                    hitSlop={8}
                    style={styles.link}>
                    <AppText variant="caption" tone="primaryInk">
                      تعيين كعنوان أساسي
                    </AppText>
                  </Pressable>
                )}
                {sortedAddresses.length > 1 ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void onRemove(address._id, address.label)}
                    hitSlop={8}
                    style={[styles.link, styles.remove]}>
                    <AppText variant="caption" tone="danger">
                      حذف
                    </AppText>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ))}
        </>
      ) : null}
      {error ? <AppText tone="danger">{error}</AppText> : null}
      {me?.isAdmin ? <Button kind="secondary" label="🛠️ لوحة التحكم" onPress={() => router.push("/admin")} /> : null}
      {me !== null && me !== undefined ? (
        <Button kind="danger" label="تسجيل الخروج" onPress={() => void signOut()} />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: space.xxl },
  screen: { padding: space.lg, gap: space.md },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
    gap: space.xs,
  },
  defaultCard: { borderColor: colors.primary },
  identity: { flexDirection: "row", alignItems: "center", gap: space.md },
  identityText: { flex: 1, gap: 2 },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primarySoft },
  avatarFallback: { alignItems: "center", justifyContent: "center" },
  pills: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", columnGap: space.sm, marginTop: space.xs },
  providerPill: { paddingHorizontal: space.sm, borderRadius: radius.pill, backgroundColor: colors.primarySoft },
  providerText: { color: colors.primaryInk },
  ltr: { writingDirection: "ltr", textAlign: "right" },
  sectionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: space.sm },
  actions: { flexDirection: "row", gap: space.sm },
  grow: { flex: 1 },
  link: { minHeight: 44, justifyContent: "center", paddingHorizontal: space.sm },
  remove: { marginStart: "auto" },
  defaultPill: { paddingHorizontal: space.sm, borderRadius: radius.pill, backgroundColor: colors.primarySoft },
  defaultPillText: { color: colors.primaryInk },
});
