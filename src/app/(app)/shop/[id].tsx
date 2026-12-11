import Ionicons from "@expo/vector-icons/Ionicons";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { StatusBar } from "expo-status-bar";
import { router, Stack, useIsFocused, useLocalSearchParams } from "expo-router";
import { useRef, useState, type ComponentRef } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/convex/_generated/api";
import { AppText } from "@/components/app-text";
import { CART_BAR_SPACE, CartBar } from "@/components/cart-bar";
import { DishCard, pairs } from "@/components/dish-card";
import { matchesAllTerms, searchTerms, searchText } from "@/convex/lib/search";
import { PhotoBox } from "@/components/photo-box";
import { ShopStatusPill, shopState } from "@/components/shop-status";
import { Skeleton } from "@/components/skeleton";
import { Unavailable } from "@/components/unavailable";
import { useEtaMinutes } from "@/lib/eta";
import { useNow } from "@/lib/use-now";
import { card, colors, radius, space, type IconName } from "@/theme";

type Menu = NonNullable<FunctionReturnType<typeof api.catalog.shop>>;

const COVER_HEIGHT = 200;
const INFO_OVERLAP = 48;

export default function Shop() {
  const { id, dish, q } = useLocalSearchParams<{ id: string; dish?: string; q?: string }>();
  const data = useQuery(api.catalog.shop, { shopId: id });

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      {data === undefined ? (
        <MenuSkeleton />
      ) : data === null ? (
        <Unavailable message="المحل ده مش متاح دلوقتي" />
      ) : (
        <ShopMenu menu={data} focusDish={dish} query={q} />
      )}
    </>
  );
}

function ShopMenu({ menu: { shop, sections }, focusDish, query = "" }: { menu: Menu; focusDish?: string; query?: string }) {
  const terms = searchTerms(query);
  const now = useNow();
  const etaMinutes = useEtaMinutes(shop.prepMinutes);
  const insets = useSafeAreaInsets();
  const screenFocused = useIsFocused();
  const [pastCover, setPastCover] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const sectionTops = useRef(new Map<string, number>());
  const focusRowTop = useRef<number | null>(null);
  const focused = useRef(false);
  const tabsHeight = useRef(0);
  const [activeSection, setActiveSection] = useState(sections[0]?._id);
  const state = shopState(shop, now);
  const focusSection = sections.find((s) => s.products.some((p) => p._id === focusDish));
  const statusBarOverlay = pastCover ? "backdrop" : shop.imageUrl ? "scrim" : null;

  function scrollToFocusedDish() {
    const sectionTop = focusSection && sectionTops.current.get(focusSection._id);
    if (focused.current || sectionTop === undefined || focusRowTop.current === null || tabsHeight.current === 0) return;
    focused.current = true;
    scroll.current?.scrollTo({ y: sectionTop + focusRowTop.current - tabsHeight.current - space.md, animated: false });
  }

  return (
    <View style={styles.screen}>
      {screenFocused ? <StatusBar style={statusBarOverlay === "scrim" ? "light" : "dark"} animated /> : null}
      <ScrollView
        ref={scroll}
        contentContainerStyle={{ paddingBottom: CART_BAR_SPACE + insets.bottom }}
        stickyHeaderIndices={[1]}
        scrollEventThrottle={32}
        onScroll={(event) => {
          const { contentOffset, layoutMeasurement, contentSize } = event.nativeEvent;
          setPastCover(contentOffset.y > COVER_HEIGHT - INFO_OVERLAP);
          const atEnd = contentOffset.y + layoutMeasurement.height >= contentSize.height - space.sm;
          const y = contentOffset.y + tabsHeight.current + space.lg;
          const current = atEnd ? sections.at(-1) : sections.filter((s) => (sectionTops.current.get(s._id) ?? Infinity) <= y).at(-1);
          setActiveSection(current?._id ?? sections[0]?._id);
        }}>
        <View>
          <PhotoBox
            imageUrl={shop.imageUrl}
            style={[styles.cover, { height: COVER_HEIGHT + insets.top }]}
          />
          <View style={[styles.topBar, { top: insets.top + space.md }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="رجوع"
              onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
              style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
              <Ionicons name="chevron-forward" size={22} color={colors.ink} />
            </Pressable>
          </View>
          <View style={styles.info}>
            <View style={styles.titleRow}>
              <AppText variant="title" style={styles.name}>
                {shop.name}
              </AppText>
              <ShopStatusPill shop={shop} now={now} />
            </View>
            {shop.description ? (
              <AppText variant="caption" tone="muted">
                {shop.description}
              </AppText>
            ) : null}
            <View style={styles.stats}>
              <Stat icon="star" value={shop.rating.toFixed(1)} label="التقييم" />
              <View style={styles.divider} />
              <Stat value={etaMinutes === undefined ? "..." : `${etaMinutes} د`} label="التوصيل" />
            </View>
            {state === "open" ? null : (
              <View style={styles.notice}>
                <AppText variant="caption" tone="warningInk">
                  {state === "paused"
                    ? "المحل واقف استقبال طلبات شوية، جرب كمان شوية."
                    : "اتفرج على المنيو واطلب لما المحل يفتح."}
                </AppText>
              </View>
            )}
          </View>
        </View>

        <View
          style={[styles.tabsSticky, { marginTop: -insets.top, paddingTop: insets.top }]}
          onLayout={(e) => {
            tabsHeight.current = e.nativeEvent.layout.height;
            scrollToFocusedDish();
          }}>
          <View style={styles.tabsBar}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
              {sections.map((section) => {
                const active = section._id === activeSection;
                return (
                  <Pressable
                    key={section._id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      const top = sectionTops.current.get(section._id);
                      if (top !== undefined) scroll.current?.scrollTo({ y: top - tabsHeight.current, animated: true });
                    }}
                    style={[styles.tab, active && styles.tabActive]}>
                    <AppText variant="subtitle" tone={active ? "primary" : "muted"}>
                      {section.name}
                    </AppText>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>

        {sections.map((section, sectionIndex) => (
          <View
            key={section._id}
            style={styles.section}
            onLayout={(e) => {
              sectionTops.current.set(section._id, e.nativeEvent.layout.y);
              scrollToFocusedDish();
            }}>
            {sectionIndex > 0 ? <AppText variant="title">{section.name}</AppText> : null}
            {pairs(section.products).map((pair) => (
              <View
                key={pair[0]._id}
                style={styles.row}
                onLayout={(e) => {
                  if (!pair.some((p) => p._id === focusDish)) return;
                  focusRowTop.current = e.nativeEvent.layout.y;
                  scrollToFocusedDish();
                }}>
                {pair.map((product) => (
                  <DishCard
                    key={product._id}
                    product={product}
                    shop={shop}
                    now={now}
                    highlighted={product._id === focusDish || (terms.length > 0 && matchesAllTerms(searchText(product), terms))}
                    style={styles.cell}
                  />
                ))}
                {pair.length === 1 ? <View style={styles.cell} /> : null}
              </View>
            ))}
          </View>
        ))}
      </ScrollView>
      {insets.top > 0 && statusBarOverlay ? (
        <Animated.View
          key={statusBarOverlay}
          entering={FadeIn.duration(200)}
          exiting={FadeOut.duration(200)}
          style={[
            styles[statusBarOverlay],
            { height: statusBarOverlay === "backdrop" ? insets.top : insets.top + space.xl },
          ]}
        />
      ) : null}
      <CartBar overSafeArea />
    </View>
  );
}

function Stat({ icon, value, label }: { icon?: IconName; value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <View style={styles.statValue}>
        {icon ? <Ionicons name={icon} size={16} color={colors.warning} /> : null}
        <AppText variant="subtitle" numberOfLines={1}>
          {value}
        </AppText>
      </View>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
    </View>
  );
}

function MenuSkeleton() {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.skeleton} aria-busy>
      <Skeleton height={COVER_HEIGHT + insets.top} radius={0} />
      <View style={styles.skeletonBody}>
        <Skeleton height={130} radius={radius.lg} />
        <View style={styles.row}>
          <Skeleton width="48%" height={190} radius={radius.lg} />
          <Skeleton width="48%" height={190} radius={radius.lg} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  pressed: { opacity: 0.8 },
  cover: { borderRadius: 0 },
  // react-native-web turns start/end into physical left/right; a full-width row follows RTL on every platform.
  topBar: { position: "absolute", left: space.lg, right: space.lg, flexDirection: "row" },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  info: { marginTop: -INFO_OVERLAP, marginBottom: space.md, marginHorizontal: space.lg, padding: space.lg, gap: space.sm, ...card },
  titleRow: { flexDirection: "row", alignItems: "center", gap: space.sm },
  name: { flex: 1 },
  stats: { flexDirection: "row", alignItems: "center", paddingTop: space.sm },
  stat: { flex: 1, alignItems: "center" },
  statValue: { flexDirection: "row", alignItems: "center", gap: space.xs },
  divider: { width: 1, alignSelf: "stretch", backgroundColor: colors.border },
  notice: { padding: space.md, borderRadius: radius.md, backgroundColor: colors.warningSoft },
  scrim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    pointerEvents: "none",
    backgroundImage: "linear-gradient(rgba(0, 0, 0, 0.35), rgba(0, 0, 0, 0))",
  },
  backdrop: { position: "absolute", top: 0, left: 0, right: 0, pointerEvents: "none", backgroundColor: colors.background },
  tabsSticky: { pointerEvents: "box-none" },
  tabsBar: {
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tabs: { paddingHorizontal: space.lg, gap: space.lg },
  tab: { minHeight: 48, justifyContent: "center", borderBottomWidth: 3, borderBottomColor: "transparent" },
  tabActive: { borderBottomColor: colors.primary },
  section: { paddingHorizontal: space.lg, paddingTop: space.lg, gap: space.lg },
  row: { flexDirection: "row", gap: space.md },
  cell: { flex: 1 },
  skeleton: { flex: 1, backgroundColor: colors.background },
  skeletonBody: { padding: space.lg, gap: space.lg },
});
