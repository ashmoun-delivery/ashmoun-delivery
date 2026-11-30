import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { CategoryArt } from "@/components/category-art";
import { FlashOfferCard } from "@/components/flash-offer-card";
import { OfferBanner } from "@/components/offer-banner";
import { PromoCarousel } from "@/components/promo-carousel";
import { api } from "@/convex/_generated/api";
import { useResponsive } from "@/lib/responsive";
import { fonts, radius, space } from "@/theme";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useQuery } from "convex/react";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  Animated,
  Image,
  BackHandler,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

const ORANGE = "#F26A1B";

const SEARCH_WORDS = ["طعام", "بقالة", "وجبات خفيفة", "المزيد"];

// Small promotional tags on the category tiles, like the ones in the reference design.
// Purely presentational: categories without an entry simply render without a badge.

export default function Home() {
  const categories = useQuery(api.catalog.categories);
  const addresses = useQuery(api.addresses.mine);
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [promoOpen, setPromoOpen] = useState(false);
  const [promoProgress] = useState(() => new Animated.Value(0));
  const [placeholder, setPlaceholder] = useState(`ابحث عن ${SEARCH_WORDS[0]}`);
  const { width } = useResponsive();
  const bannerWidth = Math.min(width, 480) - space.lg * 2 - 24;

  // Get the default address or first address
  const defaultAddress = addresses?.find((a) => a.isDefault) ?? addresses?.[0];
  const hasSavedLocation = !!defaultAddress;

  useEffect(() => {
    let wordIndex = 0;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let intervalId: ReturnType<typeof setInterval> | undefined;

    const prefix = "ابحث عن ";
    const TYPING_MS = 55;
    const ERASING_MS = 30;
    // Hold the finished word long enough to read it.
    const READ_PAUSE_MS = 1800;

    const typeNextWord = () => {
      const nextWord = SEARCH_WORDS[wordIndex % SEARCH_WORDS.length];
      wordIndex += 1;
      let charCount = 0;
      setPlaceholder(prefix);
      intervalId = setInterval(() => {
        charCount += 1;
        if (charCount <= nextWord.length) {
          setPlaceholder(prefix + nextWord.slice(0, charCount));
        } else {
          if (intervalId) clearInterval(intervalId);
          timeoutId = setTimeout(eraseCurrentWord, READ_PAUSE_MS);
        }
      }, TYPING_MS);
    };

    const eraseCurrentWord = () => {
      const currentWord = SEARCH_WORDS[(wordIndex - 1 + SEARCH_WORDS.length) % SEARCH_WORDS.length];
      let text = currentWord;
      intervalId = setInterval(() => {
        if (text.length === 0) {
          if (intervalId) clearInterval(intervalId);
          // Back-to-back: the next word starts typing the moment the old one is gone.
          typeNextWord();
        } else {
          text = text.slice(0, -1);
          setPlaceholder(prefix + text);
        }
      }, ERASING_MS);
    };

    timeoutId = setTimeout(typeNextWord, 1200);

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      if (intervalId) clearInterval(intervalId);
    };
  }, []);

  // The free-delivery ticker opens a sheet that grows out of it, upwards.
  const openPromo = useCallback(() => {
    setPromoOpen(true);
    Animated.timing(promoProgress, {
      toValue: 1,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [promoProgress]);

  const closePromo = useCallback(() => {
    Animated.timing(promoProgress, {
      toValue: 0,
      duration: 180,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) setPromoOpen(false);
    });
  }, [promoProgress]);

  // Android back closes the sheet instead of leaving the screen.
  useEffect(() => {
    if (!promoOpen) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      closePromo();
      return true;
    });
    return () => sub.remove();
  }, [promoOpen, closePromo]);

  // Categories come straight from the catalog, so the grid always matches the DB (and its order).
  const sections = categories ?? [];

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.list, Platform.OS === "web" && styles.listWeb]}
        showsVerticalScrollIndicator={false}
        scrollEnabled={true}>
        {/* Full-bleed orange header with the doodles, location, search and the wavy bottom edge */}
        <View style={[styles.orangeHeader, { paddingTop: Platform.OS === "web" ? 16 : Math.max(4, insets.top - 4) }]}>
          {/* Top header icons: hamburger, grocery cart, flowers — big and clear, in background. */}
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Image
              source={{ uri: "https://img.icons8.com/quill/100/hamburger.png" }}
              style={[styles.doodle, styles.doodlePad, { width: 72, height: 72, tintColor: "#141414", opacity: 0.4 }]}
            />
            <Ionicons
              name="cart-outline"
              size={64}
              color="#141414"
              style={[styles.doodle, styles.doodleGift, { opacity: 0.4 }]}
            />
            <Ionicons
              name="flower-outline"
              size={64}
              color="#141414"
              style={[styles.doodle, styles.doodleSparkle, { opacity: 0.4 }]}
            />
          </View>

          {/* Delivery location */}
          <Pressable
            style={styles.deliveryLocation}
            accessibilityRole="button"
            accessibilityLabel="تغيير موقع التوصيل"
            onPress={() => router.push({ pathname: "/select-location", params: { from: "/" } })}>
            <AppText style={styles.deliveryLocationLabel}>التوصيل إلى</AppText>
            <AppText
              style={[
                styles.deliveryLocationValue,
                hasSavedLocation ? styles.deliveryLocationSaved : styles.deliveryLocationEmpty,
              ]}
              numberOfLines={1}>
              {hasSavedLocation
                ? `${defaultAddress.zoneName}${defaultAddress.street ? `، ${defaultAddress.street}` : ""}${defaultAddress.landmark ? `، ${defaultAddress.landmark}` : ""}`
                : "حدد موقعك"}
            </AppText>
            <Ionicons name="chevron-down" size={18} color="#fff" />
          </Pressable>

          <View style={[styles.search, searchFocused && styles.searchFocused]}>
            <Ionicons name="search" size={20} color="#333" />
            <TextInput
              accessibilityLabel="ابحث عن الطعام"
              placeholder={placeholder}
              placeholderTextColor="#1a1a1a"
              returnKeyType="search"
              clearButtonMode="while-editing"
              value={search}
              onChangeText={setSearch}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              style={[styles.searchInput, webNoOutline]}
            />
          </View>
          {/* Wave separator: the header ends in a smooth white wave that leads into the page. */}
          <View pointerEvents="none" style={styles.svgWaveWrapper}>
            <Svg
              width="100%"
              height="100%"
              viewBox="0 0 375 40"
              preserveAspectRatio="none"
              style={styles.svgWave}>
              <Path
                d="M 0 18 C 20.8 14, 41.7 14, 62.5 18 C 83.3 22, 104.2 22, 125 18 C 145.8 14, 166.7 14, 187.5 18 C 208.3 22, 229.2 22, 250 18 C 270.8 14, 291.7 14, 312.5 18 C 333.3 22, 354.2 22, 375 18 L 375 40 L 0 40 Z"
                fill="#fff"
              />
            </Svg>
          </View>
        </View>

        {/* Category grid — four shortcuts per row, two rows, read right-to-left. */}
        {sections.length > 0 ? (
          <>
            <View style={styles.quickLinks}>
               {sections.slice(0, 8).map((c) => {
                 return (
                   <Pressable
                    key={c._id}
                    accessibilityRole="button"
                    accessibilityLabel={c.name}
                    style={styles.quickLink}
                    onPress={() =>
                      router.push({ pathname: "/category/[slug]", params: { slug: c.slug ?? c._id } })
                    }>
                     <View style={styles.quickLinkTile}>
                       <View style={styles.quickLinkArt}>
                         <CategoryArt name={c.name} emoji={c.emoji} size={52} />
                       </View>
                      <AppText style={styles.quickLinkLabel} numberOfLines={2}>
                        {c.name}
                      </AppText>
                    </View>
                  </Pressable>
                );
              })}
            </View>
            {sections.length > 8 ? (
              <View style={styles.sectionsHeader}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="عرض كل الأقسام"
                  style={styles.showAllButton}
                  onPress={() => router.navigate("/categories")}>
                  <AppText style={styles.showAllText}>عرض الكل</AppText>
                  <Ionicons name="chevron-back" size={16} color={ORANGE} />
                </Pressable>
              </View>
            ) : null}
          </>
        ) : null}

        {/* Section title above the promo banners. */}
        <View style={styles.sectionHeader}>
          <AppText style={styles.sectionTitle}>استخدم ووفر</AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="عرض كل العروض"
            style={styles.sectionLink}
            onPress={() => router.navigate("/categories")}>
            <AppText style={styles.sectionLinkText}>عرض الكل</AppText>
            <Ionicons name="chevron-back" size={14} color={ORANGE} />
          </Pressable>
        </View>

        {/* Promo banners: one card at a time, each sliding off to the right as the next arrives. */}
        <View style={styles.bannerWrap}>
          <PromoCarousel width={bannerWidth}>
            <FlashOfferCard width={bannerWidth} />
            <OfferBanner
              width={bannerWidth}
              background="#1B7F4B"
              artBackground="#E8F5EC"
              emoji="🛒"
              kicker="سوق البقالة"
              headline="خصم 20%"
              note="على أول طلب بقالة"
            />
            <OfferBanner
              width={bannerWidth}
              background="#0F5E9C"
              artBackground="#E6F2FA"
              emoji="💊"
              kicker="الصيدلية"
              headline="توصيل 30 دقيقة"
              note="أدوية ومستلزمات طبية"
            />
            <OfferBanner
              width={bannerWidth}
              background="#C2185B"
              artBackground="#FCE8F1"
              emoji="💐"
              kicker="الورود"
              headline="خصم 25%"
              note="على كل بوكيهات الورد"
            />
            <View style={[styles.banner, styles.bannerBlack, { width: bannerWidth }]}>
              <View style={styles.bfBody}>
                <AppText style={styles.bfGifts}>🎁 🛍️</AppText>
                <View style={styles.bfRibbon}>
                  <AppText style={styles.bfRibbonText}>BLACK FRIDAY</AppText>
                </View>
                <AppText style={styles.bfText}>خصومات تخطف العرض</AppText>
              </View>
            </View>
            <View style={[styles.banner, styles.bannerWelcome, { width: bannerWidth }]}>
              <View style={styles.welcomeBody}>
                <AppText style={styles.welcomeEmoji}>🛵</AppText>
                <View style={styles.welcomeTextBlock}>
                  <AppText style={styles.welcomeTitle}>مرحبًا بك في أشمون</AppText>
                  <AppText style={styles.welcomeText}>توصيل مجاني لطلبك الأول</AppText>
                </View>
              </View>
            </View>
          </PromoCarousel>
        </View>
      </ScrollView>

      {/* Pinned free-delivery ticker glued above the tab bar footer. Tapping it grows the promo sheet upwards. */}
      <Pressable
        style={[
          styles.ticker,
          { paddingBottom: insets.bottom + (Platform.OS === "ios" ? 16 : Platform.OS === "web" ? 8 : 12) },
        ]}
        accessibilityRole="button"
        accessibilityState={{ expanded: promoOpen }}
        onPress={promoOpen ? closePromo : openPromo}>
        <View style={styles.tickerContent}>
          <View style={styles.tickerChip}>
            <AppText style={styles.tickerChipText}>توصيل مجاني</AppText>
          </View>
          <View style={styles.tickerMessage}>
            <AppText style={styles.tickerText} numberOfLines={2}>
              لأول طلب داخل مركز بركة السبع
            </AppText>
            <Ionicons
              name={promoOpen ? "chevron-down" : "chevron-up"}
              size={18}
              color="#fff"
            />
          </View>
        </View>
      </Pressable>

      {promoOpen ? (
        <View style={styles.promoLayer}>
          <Animated.View
            style={[
              styles.promoScrim,
              { opacity: promoProgress.interpolate({ inputRange: [0, 1], outputRange: [0, 0.45] }) },
            ]}>
            <Pressable
              style={StyleSheet.absoluteFill}
              accessibilityLabel="إغلاق عرض التوصيل المجاني"
              onPress={closePromo}
            />
          </Animated.View>

          {/* Full-width sheet pinned to the bottom edge, covering the ticker underneath. */}
          <Animated.View
            style={[
              styles.promoSheet,
              {
                opacity: promoProgress,
                transform: [
                  {
                    translateY: promoProgress.interpolate({ inputRange: [0, 1], outputRange: [360, 0] }),
                  },
                ],
              },
            ]}>
            {/* Decorative only: dragging or pressing the handle must not dismiss the sheet. */}
            <View pointerEvents="none" style={styles.promoHandle} />
            <Pressable
              onPress={closePromo}
              accessibilityRole="button"
              accessibilityLabel="إغلاق"
              hitSlop={10}
              style={styles.promoClose}>
              <Ionicons name="close" size={16} color="#48240C" />
            </Pressable>
            <View style={styles.promoTitleWrap}>
              <AppText style={styles.promoTitle}>توصيل مجاني لأول طلب داخل مركز بركة السبع</AppText>
            </View>
            <Button
              label="اطلب الآن"
              onPress={() => {
                closePromo();
                router.navigate("/categories");
              }}
            />
          </Animated.View>
        </View>
      ) : null}
    </View>
  );
}

const webNoOutline: object = Platform.OS === "web" ? { outlineStyle: "none" } : {};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  list: { paddingBottom: 94 },
  listWeb: { paddingBottom: 78 },
  // Header
  orangeHeader: {
    backgroundColor: ORANGE,
    paddingBottom: 12,
    gap: space.xs,
    paddingHorizontal: space.lg,
    overflow: "visible",
  },
  doodle: { position: "absolute" },
  doodleGift: { top: -16, right: 92, transform: [{ rotate: "-12deg" }] },
  doodlePad: { top: -12, right: 4, transform: [{ rotate: "8deg" }] },
  doodleSparkle: { top: 4, left: 74 },
  doodleSlice: { top: 34, left: 18, transform: [{ rotate: "12deg" }] },
   // Header icons row
   headerIconsRow: {
     flexDirection: "row",
     alignItems: "center",
     justifyContent: "space-around",
     paddingVertical: space.xs,
     marginBottom: space.xs,
   },
  // reserves the left edge, so the row keeps room on both sides and stays centered.
deliveryLocation: {
      minHeight: 36,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "flex-start",
      gap: space.xs,
      paddingLeft: space.md,
    },
  deliveryLocationLabel: {
    color: "#fff",
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 22,
    opacity: 0.95,
  },
  deliveryLocationValue: {
    color: "#fff",
    fontFamily: fonts.black,
    fontSize: 19,
    lineHeight: 26,
    flexShrink: 1,
  },
  deliveryLocationSaved: {
    opacity: 1,
  },
  deliveryLocationEmpty: {
    opacity: 0.85,
  },
  search: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    borderRadius: radius.pill,
    backgroundColor: "#fff",
    paddingHorizontal: space.lg,
    marginBottom: 2,
  },
  searchFocused: { borderWidth: 2, borderColor: "#141414" },
  searchInput: { flex: 1, minHeight: 46, fontFamily: fonts.medium, fontSize: 15, color: "#000", textAlign: "right" },
  svgWaveWrapper: {
    position: "absolute",
    bottom: -1,
    left: 0,
    right: 0,
    height: 16,
  },
  svgWave: {
    width: "100%",
    height: "100%",
  },
  // Category grid — quick category shortcuts above the offers.
  // The app is RTL (dir="rtl" / forcesRTL), so a plain "row" already starts at the right edge.
  sectionsHeader: {
    alignItems: "center",
    marginTop: space.sm,
    marginBottom: space.xs,
    paddingHorizontal: space.lg,
  },
  showAllButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    borderWidth: 2,
    borderColor: ORANGE,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
  },
  showAllText: {
    color: ORANGE,
    fontWeight: "800",
    fontSize: 14,
  },
  quickLinks: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "stretch",
    rowGap: space.sm,
    marginTop: space.lg,
    marginBottom: space.xs,
    paddingHorizontal: space.md,
  },
  quickLink: { width: "25%", paddingHorizontal: 4 },
  quickLinkTile: {
     height: 84,
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
    paddingTop: 12,
    paddingBottom: 6,
    paddingHorizontal: 4,
    borderRadius: 18,
    backgroundColor: "#F8F1E7",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  quickLinkBadge: {
    position: "absolute",
    top: 5,
    right: 5,
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    backgroundColor: "#141414",
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  quickLinkBadgeText: {
    color: "#fff",
    fontFamily: fonts.bold,
    fontSize: 9,
    lineHeight: 13,
  },
  quickLinkBadgeRocket: { fontSize: 9, lineHeight: 13 },
  quickLinkArt: {
    alignItems: "center",
    justifyContent: "center",
    height: 44,
  },
  quickLinkLabel: {
    color: "#48240C",
    fontFamily: fonts.bold,
    fontSize: 13,
    lineHeight: 16,
    textAlign: "center",
    width: "100%",
  },
  // Section title above the promo carousel.
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: space.lg,
    marginTop: space.lg,
    marginBottom: space.sm,
  },
  sectionTitle: { color: "#1F1A17", fontFamily: fonts.black, fontSize: 21, lineHeight: 28 },
  sectionLink: { flexDirection: "row", alignItems: "center", gap: 2 },
  sectionLinkText: { color: ORANGE, fontFamily: fonts.bold, fontSize: 13 },
  // Banner carousel: the track is wider than a card so the neighbouring offers peek in at the edges.
  bannerWrap: { marginTop: space.xs, alignItems: "center" },
  banner: {
    borderRadius: radius.lg,
    overflow: "hidden",
    minHeight: 170,
    flexDirection: "row",
    padding: space.md,
  },
  bannerBlack: { backgroundColor: "#141414" },
  bannerWelcome: { backgroundColor: "#FFF3E0" },
  // Black Friday banner
  bfBody: { flex: 1, alignItems: "center", justifyContent: "center", gap: space.sm },
  bfGifts: { fontSize: 30, lineHeight: 42, transform: [{ rotate: "-8deg" }] },
  bfRibbon: {
    backgroundColor: ORANGE,
    borderRadius: 6,
    paddingHorizontal: 18,
    paddingVertical: 10,
    transform: [{ rotate: "-8deg" }],
    borderStyle: "dashed",
    borderWidth: 2,
    borderColor: "#5A2B0D",
  },
  bfRibbonText: { color: "#fff", fontWeight: "900", fontSize: 20, letterSpacing: 2 },
  bfText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  // Welcome banner
  welcomeBody: { flex: 1, flexDirection: "row", alignItems: "center", gap: space.md, justifyContent: "center" },
  welcomeEmoji: { fontSize: 40, lineHeight: 54 },
  welcomeTextBlock: { gap: 2, alignItems: "flex-start" },
  welcomeTitle: { fontWeight: "800", fontSize: 18 },
  welcomeText: { color: "#5F564F", fontSize: 13 },
  // Pinned ticker above the tab bar
  ticker: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: ORANGE,
    paddingVertical: 12,
    paddingHorizontal: space.md,
    paddingBottom: Platform.OS === "ios" ? 16 : Platform.OS === "web" ? 8 : 12,
  },
  tickerContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
  },
  tickerMessage: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 },
  tickerChip: { backgroundColor: "#311419", borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 },
  tickerChipText: { color: "#ffff00", fontWeight: "800", fontSize: 16 },
  tickerText: { color: "#fff", fontWeight: "700", fontSize: 15, lineHeight: 22, flexShrink: 1 },
  // Free-delivery sheet that grows out of the ticker
  promoLayer: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  promoScrim: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#141414" },
  promoSheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#fff",
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: space.lg,
    paddingTop: 14,
    paddingBottom: space.xl,
    gap: space.sm,
    shadowColor: "#141414",
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: -6 },
    elevation: 10,
  },
  promoHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: "#E3DED8", alignSelf: "center" },
  promoClose: {
    position: "absolute",
    top: 8,
    right: 14,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "#D9CFC3",
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
  promoTitleWrap: {
    alignSelf: "flex-start",
    marginTop: space.lg,
    backgroundColor: "#311419",
    borderRadius: 12,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    marginBottom: space.xs,
  },
  promoTitle: { color: "#ffff00", fontWeight: "900", fontSize: 19, lineHeight: 28 },
  promoBody: { color: "#5F564F", fontSize: 14, lineHeight: 22, marginBottom: space.xs },
});
