import { AppText } from "@/components/app-text";
import { EmojiTile } from "@/components/emoji-tile";
import { shopState, ShopStatusBadge, todayHoursLabel } from "@/components/shop-status";
import { Unavailable } from "@/components/unavailable";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useNow } from "@/lib/use-now";
import { colors, fonts, formatPrice, radius, space } from "@/theme";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useQuery } from "convex/react";
import { router, useLocalSearchParams } from "expo-router";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const BURGUNDY = "#6E2433";
const PAPER = "#FBF3E7";
const CREAM = "#F3E7D3";
const SAGE = "#7E9270";
const SAGE_SOFT = "#E7ECDF";
const WARM_BORDER = "#E7D8C3";

export default function ShopInfo() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const insets = useSafeAreaInsets();
  const now = useNow();
  const data = useQuery(api.catalog.shopBySlug, { slug });
  const shopReviews = useQuery(api.reviews.list, { shopId: data?.shop?._id ?? "" });

  const reviewList = shopReviews ?? [];
  const reviewCount = reviewList.length;
  const reviewRating =
    reviewCount > 0 ? reviewList.reduce((sum, r) => sum + r.rating, 0) / reviewCount : undefined;

  if (data === undefined) return <ActivityIndicator style={styles.loading} color={colors.primary} />;
  if (data === null) return <Unavailable message="هذا المحل غير متاح حاليًا" />;

  const { shop } = data;
  const state = shopState(shop, now);

  return (
    <>
      <View style={styles.customHeader}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="العودة"
          style={styles.headerButton}
          onPress={() => router.back()}>
          <Ionicons name="chevron-forward" size={24} color={colors.ink} />
        </Pressable>
        <AppText variant="subtitle" tone="ink" style={styles.headerTitle} numberOfLines={1}>
          معلومات المطعم
        </AppText>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.contentContainer, { paddingBottom: space.lg + insets.bottom }]}>
        <View style={styles.heroWrap}>
          {shop.imageUrl ? (
            <Image
              source={{ uri: shop.imageUrl }}
              style={styles.heroBg}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.heroBg, styles.heroBgFallback]} />
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="عرض كل معلومات المطعم"
            style={styles.shopHeader}>
            {shop.imageUrl ? (
              <Image source={{ uri: shop.imageUrl }} style={styles.headerImage} />
            ) : (
              <EmojiTile emoji={shop.emoji} tint={SAGE_SOFT} size={48} />
            )}
            <View style={styles.shopHeaderInfo}>
              <AppText variant="display" tone="ink" style={styles.shopTitle} numberOfLines={1}>
                {shop.name}
              </AppText>
              <View style={styles.shopMeta}>
                <ShopStatusBadge state={state} onTint />
                <AppText variant="caption" tone="muted" style={styles.shopHours}>
                  · {todayHoursLabel(shop, now)}
                </AppText>
              </View>
              {reviewRating != null && reviewCount > 0 && (
                <AppText variant="caption" tone="primaryInk" style={styles.shopRating}>
                  {reviewRating.toFixed(1)} ({reviewCount} تقييم)
                </AppText>
              )}
              {!reviewCount && (
                <AppText variant="caption" tone="muted" style={styles.shopRating}>
                  لا توجد تقييمات بعد
                </AppText>
              )}
            </View>
          </Pressable>
        </View>

        <View style={styles.infoSection}>
          <AppText variant="title" style={[styles.infoTitle, { fontFamily: fonts.bold }]}>
            معلومات المطعم
          </AppText>
          {shop.description ? (
            <AppText variant="body" tone="muted" style={styles.infoText}>
              {shop.description}
            </AppText>
          ) : null}
          <View style={styles.infoRow}>
            <AppText variant="caption" tone="muted" style={styles.infoLabel}>
              الاسم
            </AppText>
            <AppText variant="caption" tone="ink" style={styles.infoValue}>
              {shop.name}
            </AppText>
          </View>
          {data.category?.name ? (
            <View style={styles.infoRow}>
              <AppText variant="caption" tone="muted" style={styles.infoLabel}>
                التصنيف
              </AppText>
              <AppText variant="caption" tone="ink" style={styles.infoValue}>
                {data.category.name}
              </AppText>
            </View>
          ) : null}
          <View style={styles.infoRow}>
            <AppText variant="caption" tone="muted" style={styles.infoLabel}>
              الحالة
            </AppText>
            <AppText variant="caption" tone="ink" style={styles.infoValue}>
              {state === "open" ? "مفتوح" : state === "closed" ? "مغلق" : "متوقف مؤقتًا"}
            </AppText>
          </View>
          <View style={styles.infoRow}>
            <AppText variant="caption" tone="muted" style={styles.infoLabel}>
              مواعيد العمل اليوم
            </AppText>
            <AppText variant="caption" tone="ink" style={styles.infoValue}>
              {todayHoursLabel(shop, now)}
            </AppText>
          </View>
          <View style={styles.infoRow}>
            <AppText variant="caption" tone="muted" style={styles.infoLabel}>
              وقت التجهيز
            </AppText>
            <AppText variant="caption" tone="ink" style={styles.infoValue}>
              {shop.prepMinutes ? `${shop.prepMinutes} دقيقة` : "غير محدد"}
            </AppText>
          </View>
          <View style={styles.infoRow}>
            <AppText variant="caption" tone="muted" style={styles.infoLabel}>
              الحد الأدنى للطلب
            </AppText>
            <AppText variant="caption" tone="ink" style={styles.infoValue}>
              {shop.minOrder ? formatPrice(shop.minOrder) : "لا يوجد"}
            </AppText>
          </View>
          <View style={styles.infoRow}>
            <AppText variant="caption" tone="muted" style={styles.infoLabel}>
              التقييم
            </AppText>
            <AppText variant="caption" tone="ink" style={styles.infoValue}>
              {reviewRating != null && reviewCount > 0
                ? `${reviewRating.toFixed(1)} (${reviewCount} تقييم)`
                : "لا توجد تقييمات بعد"}
            </AppText>
          </View>
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: space.xxl },
  container: { flex: 1, backgroundColor: colors.background },
  contentContainer: { paddingBottom: space.lg },
  customHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    paddingBottom: space.sm,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: WARM_BORDER,
  },
  headerButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 18,
    fontFamily: fonts.bold,
    color: colors.ink,
  },
  headerSpacer: { width: 44 },
  heroWrap: {
    position: "relative",
    paddingTop: 110,
    paddingBottom: space.lg,
  },
  heroBg: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 190,
    width: "100%",
  },
  heroBgFallback: { backgroundColor: BURGUNDY },
  shopHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    marginHorizontal: space.lg,
    marginTop: space.lg,
    padding: space.lg,
    backgroundColor: PAPER,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: WARM_BORDER,
    shadowColor: "#3A2A1A",
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  headerImage: { width: 96, height: 96, borderRadius: radius.md, borderWidth: 1, borderColor: WARM_BORDER },
  shopHeaderInfo: { flex: 1 },
  shopTitle: { fontSize: 20, lineHeight: 28, fontFamily: fonts.bold, color: colors.ink },
  shopMeta: { flexDirection: "row", alignItems: "center", gap: space.sm, marginTop: space.xs },
  shopHours: { color: colors.muted },
  shopRating: { marginTop: space.xs },
  infoSection: {
    padding: space.lg,
    backgroundColor: colors.background,
  },
  infoTitle: { fontSize: 18, marginBottom: space.md },
  infoText: { marginBottom: space.lg },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: space.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  infoLabel: { color: colors.muted },
  infoValue: { color: colors.ink },
});