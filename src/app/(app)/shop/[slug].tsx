import { AppText } from "@/components/app-text";
import { EmojiTile } from "@/components/emoji-tile";
import { ShopClosedAlert } from "@/components/shop-closed-alert";
import { shopState, ShopStatusBadge, todayHoursLabel } from "@/components/shop-status";
import { SpecialOrderInput, type SpecialOrderImage } from "@/components/special-order-input";
import { Unavailable } from "@/components/unavailable";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { cartCount, cartSubtotal, useCart } from "@/lib/cart";
import { useSpecialOrder } from "@/lib/special-order";
import { useNow } from "@/lib/use-now";
import { colors, fonts, formatPrice, radius, space } from "@/theme";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useQuery } from "convex/react";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  I18nManager,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  TouchableOpacity,
  useWindowDimensions,
} from "react-native";
import type { ScrollViewProps } from "react-native";
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const BURGUNDY = "#6E2433";
const PAPER = "#FBF3E7";
const SAGE = "#7E9270";
const SAGE_SOFT = "#E7ECDF";
const WARM_BORDER = "#E7D8C3";
// Editorial palette (warm cream paper, deep burgundy, muted sage-green) drawn from
// the food-photography brief. Visual only — applies to any store loaded from the DB.
const THUMB_SIZE = 56;

type TabKey = "menu" | "reviews" | "info";
type Product = {
  _id: string;
  name: string;
  description: string;
  emoji: string;
  imageUrl?: string;
  available: boolean;
  optionGroups: { min: number; max: number; key: string }[];
  price: number;
  discountPercent?: number;
};
type Section = { _id: string; name: string; products: Product[] };

const TABS: { key: TabKey; label: string }[] = [
  { key: "menu", label: "قائمة الطعام" },
];

export default function Shop() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const insets = useSafeAreaInsets();
  const now = useNow();
  const cart = useCart();
  const data = useQuery(api.catalog.shopBySlug, { slug });
  const shopReviews = useQuery(api.reviews.list, { shopId: data?.shop?._id ?? "" });

  const reviewList = shopReviews ?? [];
  const reviewCount = reviewList.length;
  const reviewRating =
    reviewCount > 0 ? reviewList.reduce((sum, r) => sum + r.rating, 0) / reviewCount : undefined;

  const [tab, setTab] = useState<TabKey>("menu");
  const [query, setQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [showClosedAlert, setShowClosedAlert] = useState(false);
  const [addedItem, setAddedItem] = useState<string | null>(null);
  const [selectedCategoryIndex, setSelectedCategoryIndex] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [chipsAvailableWidth, setChipsAvailableWidth] = useState(0);
  const [chipsContentWidth, setChipsContentWidth] = useState(0);
  const [lastChipWidth, setLastChipWidth] = useState(0);
  const { height: windowHeight } = useWindowDimensions();

  // Cap the visible strip so the last reachable category is always cut in half:
  // the half-visible next chip is the hint that more categories can be scrolled
  // into view. When the categories genuinely overflow, the full width is used.
  const chipsVisibleWidth =
    chipsAvailableWidth > 0 && chipsContentWidth > 0 && lastChipWidth > 0
      ? Math.max(
          1,
          Math.min(chipsAvailableWidth, chipsContentWidth - lastChipWidth / 2),
        )
      : chipsAvailableWidth;

  const scrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const chipsScrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const chipsViewportRef = useRef<React.ElementRef<typeof View>>(null);
  const chipRefs = useRef<Record<number, React.ElementRef<typeof View>>>({});
  const chipsContentWidthRef = useRef(0);
  const chipsViewportWidthRef = useRef(0);
  const chipsScrollXRef = useRef(0);
  const categoryRefs = useRef<Record<string, React.ElementRef<typeof View>>>({});
  const categoryBarRef = useRef<React.ElementRef<typeof View>>(null);
  const scrollOffsetRef = useRef(0);
  // While locked, the active chip follows taps only: a tap sets it and starts
  // an animated scroll, and the sections passing under the bar on the way must
  // not steal the selection. It unlocks when the customer scrolls the items by
  // hand (drag or wheel), never on a timer.
  const spyLockedRef = useRef(false);
  const spyTokenRef = useRef(0);
  const selectedIndexRef = useRef(0);
  const scrollAnimRef = useRef<number | null>(null);
  const [scrollTarget, setScrollTarget] = useState<string | null>(null);
  const [scrollTick, setScrollTick] = useState(0);

  const lockScrollSpy = useCallback(() => {
    spyLockedRef.current = true;
  }, []);

  const unlockScrollSpy = useCallback(() => {
    spyLockedRef.current = false;
  }, []);

  const cancelSmoothScroll = useCallback(() => {
    if (scrollAnimRef.current != null) {
      cancelAnimationFrame(scrollAnimRef.current);
      scrollAnimRef.current = null;
    }
  }, []);

  // On the web the browser's own smooth scroll is very short, so a long hop
  // between categories reads as a snap. Drive it ourselves instead: a calm
  // eased glide whose duration grows a little with the distance. Native keeps
  // its built-in animated scroll, which already runs on the UI thread.
  const smoothScrollTo = useCallback(
    (scroll: React.ElementRef<typeof ScrollView>, y: number) => {
      cancelSmoothScroll();
      if (Platform.OS !== "web" || typeof requestAnimationFrame === "undefined") {
        scroll.scrollTo({ y, animated: true });
        return;
      }
      const from = scrollOffsetRef.current;
      const distance = y - from;
      if (Math.abs(distance) < 2) return;
      const duration = Math.min(800, 350 + Math.abs(distance) * 0.1);
      const start = Date.now();
      const ease = (t: number) =>
        t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const step = () => {
        const t = Math.min(1, (Date.now() - start) / duration);
        scroll.scrollTo({ y: from + distance * ease(t), animated: false });
        scrollAnimRef.current = t < 1 ? requestAnimationFrame(step) : null;
      };
      scrollAnimRef.current = requestAnimationFrame(step);
    },
    [cancelSmoothScroll],
  );

  useEffect(() => cancelSmoothScroll, [cancelSmoothScroll]);

  // Scroll to the pressed category's items (refs are read in effects).
  useEffect(() => {
    if (!scrollTarget) return;
    const target = categoryRefs.current[scrollTarget];
    const scroll = scrollRef.current;
    if (!target || !scroll) return;
    // measureInWindow callback signature is (x, y, width, height) — we need y.
    target.measureInWindow((_tx, targetY) => {
      scroll.measureInWindow((_sx, scrollY) => {
        categoryBarRef.current?.measureInWindow((_bx, _by, _bw, barH) => {
          const contentY = scrollOffsetRef.current + (targetY - scrollY);
          smoothScrollTo(scroll, Math.max(0, contentY - barH));
        });
      });
    });
  }, [scrollTick, scrollTarget, smoothScrollTo]);

  // Bottom-sheet slide-up animation (backdrop stays put, only the sheet moves)
  const sheetY = useSharedValue(windowHeight);
  useEffect(() => {
    sheetY.value = drawerOpen ? withTiming(0, { duration: 300 }) : windowHeight;
  }, [drawerOpen, windowHeight]);

  // The chip bar follows the app direction: on native that's I18nManager, on
  // the web it's the <html dir> that the root layout sets.
  const isRtlLayout =
    I18nManager.isRTL ||
    (Platform.OS === "web" &&
      typeof document !== "undefined" &&
      document.documentElement.dir === "rtl");

  // Slide the tapped chip into view, but never past the real categories: the
  // offset is clamped so the row stops as soon as the last chip is fully shown
  // (and returns to the very start for the first one) instead of scrolling into
  // empty space.
  const scrollChipBarTo = useCallback(
    (index: number, animated: boolean) => {
      const chip = chipRefs.current[index];
      const row = chipsViewportRef.current;
      if (!chip || !row) return;
      row.measureInWindow((rowX, _rowY, rowWidth) => {
        chip.measureInWindow((chipX, _chipY, chipWidth) => {
          const contentWidth = chipsContentWidthRef.current;
          const viewportWidth = rowWidth || chipsViewportWidthRef.current;
          if (contentWidth <= 0 || viewportWidth <= 0) return;
          const maxOffset = Math.max(0, contentWidth - viewportWidth);
          const current = chipsScrollXRef.current;
          // How far the row is currently scrolled away from its start edge.
          const distanceFromStart = !isRtlLayout
            ? current
            : Platform.OS === "android"
              ? maxOffset - current
              : Platform.OS === "web"
                ? -current
                : current;
          // How far the tapped chip sits from that start edge (right in RTL).
          const chipOffset = isRtlLayout
            ? distanceFromStart + (rowX + rowWidth - (chipX + chipWidth))
            : distanceFromStart + (chipX - rowX);
          // The first chip keeps the row at its very start (menu visible). Every
          // other chip is aligned to the start, clamped so the row ends exactly
          // where the last category ends — no scrolling into blank space.
          const target =
            index === 0 ? 0 : Math.min(Math.max(chipOffset, 0), maxOffset);
          // Each platform numbers the same position differently: iOS uses the
          // distance from the start edge, Android measures scrollX from the left
          // (so its RTL start is maxOffset), and browsers use a negative
          // scrollLeft from the RTL start.
          const x =
            !isRtlLayout
              ? target
              : Platform.OS === "android"
                ? maxOffset - target
                : Platform.OS === "web"
                  ? -target
                  : target;
          chipsScrollRef.current?.scrollTo({ x, animated });
        });
      });
    },
    [isRtlLayout],
  );

  // Tap-driven selection: the chip bar glides to the tapped chip while the spy
  // stays locked until the customer scrolls the items themselves.
  const selectCategory = useCallback(
    (index: number, animatedChips: boolean) => {
      selectedIndexRef.current = index;
      setSelectedCategoryIndex(index);
      scrollChipBarTo(index, animatedChips);
    },
    [scrollChipBarTo],
  );

  const [description, setDescription] = useState("");
  const [image, setImage] = useState<SpecialOrderImage>(null);
  const setSpecialOrderDraft = useSpecialOrder((s) => s.setDraft);

  // Both pharmacies and the cart's "طلب خاص" tab share the same three input
  // options; the confirmation screen then asks for the contact/delivery details
  // and writes the order to the `orders` table.
  const startPharmacyRequest = useCallback(
    (shopId: Id<"shops">, shopName: string) => {
      const text = description.trim();
      if (text.length === 0 && image === null) {
        Alert.alert("الرجاء كتابة ما تحتاجه أو رفع صورة");
        return;
      }
      setSpecialOrderDraft({
        description: text,
        imageUri: image?.uri ?? null,
        imageBase64: image?.base64 ?? null,
        imageMimeType: image?.mimeType ?? null,
        shopId,
        shopName,
      });
      router.push({ pathname: "/checkout", params: { special: "1" } });
    },
    [description, image, setSpecialOrderDraft],
  );

  const q = query.trim().toLowerCase();
  const filteredSections = useMemo(() => {
    if (!data?.sections) return [];
    return (data.sections as Section[])
      .map((section) => {
        const products = q === ""
          ? section.products
          : section.products.filter(
              (p) =>
                p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q),
            );
        return { ...section, products };
      })
      .filter((section) => section.products.length > 0);
  }, [data, q]);

  // Flat list of matches shown directly under the search input.
  const searchResults = useMemo(
    () => filteredSections.flatMap((section) => section.products),
    [filteredSections],
  );

  // Keep the active chip in sync with the section passing under the sticky
  // bar while the customer scrolls the items by hand. Every pass gets a token:
  // measurement callbacks resolve asynchronously and out of order, so stale
  // passes are dropped, and the chip only moves once every section reported.
  const syncActiveChip = useCallback(
    (scrollY: number, contentH: number, layoutH: number) => {
      if (spyLockedRef.current) return;
      const scroll = scrollRef.current;
      const bar = categoryBarRef.current;
      if (!scroll || !bar) return;
      const token = ++spyTokenRef.current;
      scroll.measureInWindow((_sx, scrollScreenY) => {
        bar.measureInWindow((_bx, _by, _bw, barH) => {
          if (spyLockedRef.current || token !== spyTokenRef.current) return;
          if (scrollY + layoutH >= contentH - 80) {
            // Near the end of the list the bottom section wins, like before.
            const last = filteredSections.length - 1;
            if (last >= 0 && last !== selectedIndexRef.current) selectCategory(last, true);
            return;
          }
          const targets: { ref: React.ElementRef<typeof View>; index: number }[] = [];
          filteredSections.forEach((section, index) => {
            const ref = categoryRefs.current[section._id];
            if (ref) targets.push({ ref, index });
          });
          if (targets.length === 0) return;
          let pending = targets.length;
          let best = -1;
          let bestY = -Infinity;
          let applied = false;
          const finish = () => {
            if (applied || pending > 0) return;
            applied = true;
            if (best >= 0 && best !== selectedIndexRef.current) selectCategory(best, true);
          };
          for (const { ref, index } of targets) {
            ref.measureInWindow((_cx, catScreenY) => {
              pending -= 1;
              if (spyLockedRef.current || token !== spyTokenRef.current) return;
              const catContentY = scrollY + (catScreenY - scrollScreenY);
              if (catContentY <= scrollY + barH + 1 && catContentY > bestY) {
                bestY = catContentY;
                best = index;
              }
              finish();
            });
          }
        });
      });
    },
    [filteredSections, selectCategory],
  );

  // A manual scroll (drag, or the wheel on the web) resumes the spy and stops
  // any glide that is still running.
  const handleManualScroll = useCallback(() => {
    cancelSmoothScroll();
    unlockScrollSpy();
  }, [cancelSmoothScroll, unlockScrollSpy]);

  // Web has no drag event for mouse wheels, so the wheel itself resumes the spy.
  const webWheelProps =
    Platform.OS === "web"
      ? ({ onWheel: handleManualScroll } as unknown as ScrollViewProps)
      : {};

  const closeSearch = useCallback(() => {
    setShowSearch(false);
    setQuery("");
  }, []);

  const addedTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (addedTimeout.current) clearTimeout(addedTimeout.current);
    },
    [],
  );

  const addToCart = useCallback(
    (shopId: Id<"shops">, shopName: string, item: Product, shop: { hours: any; paused: boolean }) => {
      // Any item with choices (size, sauce, extras…) needs the product page so
      // the customer can pick them; plain items go straight to the cart.
      const hasOptions = item.optionGroups.length > 0;
      if (hasOptions || !item.available) {
        router.push({ pathname: "/product/[id]", params: { id: item._id } });
        return;
      }
      const state = shopState(shop, Date.now());
      if (state !== "open") {
        setShowClosedAlert(true);
        return;
      }
      cart.add(
        { id: shopId, name: shopName },
        {
          productId: item._id as Id<"products">,
          name: item.name,
          emoji: item.emoji,
          optionsLabel: "",
          selections: [],
          unitPrice: item.price,
          quantity: 1,
        },
      );
      setAddedItem(item.name);
      if (addedTimeout.current) clearTimeout(addedTimeout.current);
      addedTimeout.current = setTimeout(() => setAddedItem(null), 2000);
    },
    [cart],
  );

  if (data === undefined) return <ActivityIndicator style={styles.loading} color={colors.primary} />;
  if (data === null) return <Unavailable message="هذا المحل غير متاح حاليًا" />;

  const { shop } = data;
  const state = shopState(shop, now);
  const isPharmacy = data.category?.slug === "pharmacies";
  const count = cartCount(cart.lines);
  const subtotal = cartSubtotal(cart.lines);

  const renderProductRow = (item: Product) => {
    const hasOptions = item.optionGroups.length > 0;

    return (
      <Pressable
        key={item._id}
        accessibilityRole="link"
        disabled={!item.available}
        onPress={() => {
          // Items with options always open the product page so the customer can
          // pick them — even when the shop is closed. Plain items are blocked
          // when the shop is closed/paused.
          if (hasOptions) {
            router.push({ pathname: "/product/[id]", params: { id: item._id } });
            return;
          }
          const s = shopState(shop, Date.now());
          if (s !== "open") {
            setShowClosedAlert(true);
            return;
          }
          addToCart(shop._id, shop.name, item, shop);
        }}
        style={styles.productCard}>
         {/* Product image */}
        <View style={styles.imageWrap}>
          {item.imageUrl ? (
            <Image source={{ uri: item.imageUrl }} style={styles.thumb} resizeMode="cover" />
          ) : (
            <View style={styles.emojiFill}>
              <AppText style={styles.emojiText}>{item.emoji}</AppText>
            </View>
          )}
          {/* Overlay action button inside image */}
          <View style={[styles.imageAction, hasOptions ? styles.imageActionLeft : styles.imageActionRight]}>
            {hasOptions ? (
              <Pressable
                style={styles.arrowButton}
                accessibilityRole="button"
                accessibilityLabel={`عرض تفاصيل ${item.name}`}
                disabled={!item.available}
                onPress={(e) => {
                  e.stopPropagation();
                  router.push({ pathname: "/product/[id]", params: { id: item._id } });
                }}>
                <Ionicons name="chevron-back" size={20} color={colors.onPrimary} />
              </Pressable>
            ) : (
              <Pressable
                style={[styles.addButton]}
                accessibilityRole="button"
                accessibilityLabel={`إضافة ${item.name}`}
                disabled={!item.available}
                onPress={(e) => {
                  e.stopPropagation();
                  const s = shopState(shop, Date.now());
                  if (s !== "open") {
                    setShowClosedAlert(true);
                    return;
                  }
                  addToCart(shop._id, shop.name, item, shop);
                }}>
                <AppText variant="subtitle" tone="onPrimary" style={styles.addIcon}>
                  +
                </AppText>
              </Pressable>
            )}
          </View>
        </View>
        {/* Product information */}
        <View style={styles.info}>
          <AppText variant="subtitle" tone="ink" style={styles.name} numberOfLines={1}>
            {item.name}
          </AppText>
          {item.description ? (
            <AppText variant="caption" tone="muted" style={styles.desc} numberOfLines={1}>
              {item.description}
            </AppText>
          ) : null}
        </View>
        {/* Footer – price */}
        <View style={styles.cardFooter}>
          <AppText variant="subtitle" tone="ink" style={styles.cardPrice}>
            {formatPrice(item.price)}
          </AppText>
        </View>
      </Pressable>
    );
  };

  const renderCategory = (section: Section) => {
    return (
      <>
        <AppText variant="subtitle" tone="ink" style={styles.categoryTitle}>
          {section.name}
        </AppText>
        <View style={styles.content}>
          {section.products.map((item) => renderProductRow(item))}
        </View>
      </>
    );
  };

const renderMenu = () => {
    const toggleDrawer = () => {
      setDrawerOpen(true);
    };

return (
      <View style={styles.menuContainer}>
        {/* Category Bar - Sticky at top */}
        <View ref={categoryBarRef} collapsable={false} style={styles.categoryBar}>
          <View
            onLayout={(e) => setChipsAvailableWidth(e.nativeEvent.layout.width)}
            style={styles.categoriesScrollWrapper}>
            <View
              ref={chipsViewportRef}
              collapsable={false}
              style={[
                styles.categoriesScrollFrame,
                chipsVisibleWidth > 0 ? { width: chipsVisibleWidth } : { flex: 1 },
              ]}>
            <ScrollView
              ref={chipsScrollRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              onScroll={(e) => {
                chipsScrollXRef.current = e.nativeEvent.contentOffset.x;
              }}
              scrollEventThrottle={16}
              onLayout={(e) => {
                chipsViewportWidthRef.current = e.nativeEvent.layout.width;
              }}
              onContentSizeChange={(width) => {
                chipsContentWidthRef.current = width;
                setChipsContentWidth(width);
              }}
              contentContainerStyle={styles.categoriesScrollContent}
              style={styles.categoriesScroll}>
              {/* Hamburger menu drawer trigger - next to the first section */}
              <TouchableOpacity
                style={styles.drawerTrigger}
                onPress={toggleDrawer}
                accessibilityLabel="فتح قائمة الأقسام"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name="menu" size={24} color={colors.ink} />
              </TouchableOpacity>
              {filteredSections.map((section, index) => (
                <Pressable
                  key={section._id}
                  ref={(el) => {
                    if (el) chipRefs.current[index] = el;
                  }}
                  collapsable={false}
                  onLayout={(e) => {
                    if (index === filteredSections.length - 1) {
                      setLastChipWidth(e.nativeEvent.layout.width);
                    }
                  }}
                  style={[
                    styles.categoryChip,
                    index === selectedCategoryIndex && styles.categoryChipActive,
                  ]}
                   onPress={() => {
                    spyLockedRef.current = true;
                    selectedIndexRef.current = index;
                    setSelectedCategoryIndex(index);
                    scrollChipBarTo(index, true);
                    setScrollTarget(section._id);
                    setScrollTick((t) => t + 1);
                  }}>
                  <View style={styles.categoryChipLabel}>
                    <AppText
                      variant="subtitle"
                      style={[styles.categoryChipText, styles.categoryChipTextBold, styles.categoryChipTextSizer]}
                      numberOfLines={1}>
                      {section.name}
                    </AppText>
                    <AppText
                      variant="subtitle"
                      style={[
                        styles.categoryChipText,
                        index === selectedCategoryIndex && styles.categoryChipTextActive,
                        styles.categoryChipTextOverlay,
                      ]}
                      numberOfLines={1}>
                      {section.name}
                    </AppText>
                  </View>
                  {index === selectedCategoryIndex && (
                    <View style={styles.categoryUnderlineTrack}>
                      <View style={styles.categoryUnderline} />
                    </View>
                  )}
                </Pressable>
              ))}
            </ScrollView>
            </View>
          </View>
        </View>

        <View style={styles.menuList}>
          {filteredSections.map((section) => (
            <View
              key={section._id}
              collapsable={false}
              ref={(el) => { if (el) categoryRefs.current[section._id] = el; }}>
              {renderCategory(section)}
            </View>
          ))}
          {filteredSections.length === 0 && (
            <AppText variant="body" tone="muted" style={styles.empty}>
              لا توجد أصناف مطابقة للبحث
            </AppText>
          )}
        </View>

        {/* Sections bottom sheet - slides up from the bottom */}
        <Modal
          visible={drawerOpen}
          transparent
          animationType="none"
          onRequestClose={() => setDrawerOpen(false)}>
          <Pressable style={styles.drawerBackdrop} onPress={() => setDrawerOpen(false)}>
            <Animated.View style={[styles.drawerSheet, { paddingBottom: insets.bottom + space.lg }, { transform: [{ translateY: sheetY }] }]}>
              <Pressable onPress={(e) => e.stopPropagation()}>
                <View style={styles.drawerHandle} />
                <AppText variant="subtitle" tone="ink" style={styles.drawerTitle}>الأقسام</AppText>
                <ScrollView style={styles.drawerList}>
                  {filteredSections.map((section, index) => (
                    <Pressable
                      key={section._id}
                      style={styles.drawerItem}
                       onPress={() => {
                        lockScrollSpy();
                        selectCategory(index, true);
                        setDrawerOpen(false);
                        setScrollTarget(section._id);
                        setScrollTick((t) => t + 1);
                      }}>
                      <AppText variant="subtitle" tone="ink" style={styles.drawerItemName}>
                        {section.name}
                      </AppText>
                      <Ionicons name="chevron-back" size={18} color={colors.muted} />
                    </Pressable>
                  ))}
                </ScrollView>
              </Pressable>
            </Animated.View>
          </Pressable>
        </Modal>
      </View>
    );
  };

  const renderPharmacyRequest = () => {
    const disabled = image === null && description.trim().length === 0;
    return (
      <View style={styles.requestCard}>
        <AppText variant="subtitle" tone="ink" style={styles.requestTitle}>
          أرسل طلبك إلى {shop.name}
        </AppText>
        <AppText variant="caption" tone="muted" style={styles.requestHint}>
          اكتب ما تحتاجه، أو أرسل صورة، أو التقط صورة للروشتة الطبية.
        </AppText>
        <SpecialOrderInput
          description={description}
          onChangeDescription={setDescription}
          image={image}
          onChangeImage={setImage}
        />
        <Pressable
          style={[styles.submitButton, disabled && styles.submitButtonDisabled]}
          accessibilityRole="button"
          disabled={disabled}
          onPress={() => startPharmacyRequest(shop._id, shop.name)}>
          <AppText variant="subtitle" tone="onPrimary" style={styles.submitLabel}>
            متابعة الطلب
          </AppText>
        </Pressable>
      </View>
    );
  };

  const renderInfo = () => (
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
  );

return (
    <View style={{ flex: 1, position: "relative" }}>
      {/* Full-screen search view... modal remains */}
      <Modal
        visible={showSearch}
        transparent={false}
        animationType="slide"
        onRequestClose={closeSearch}>
        <View style={[styles.searchScreen, { paddingTop: insets.top }]}>
          <View style={styles.searchHeaderRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="إغلاق البحث"
              style={styles.headerButton}
              onPress={closeSearch}>
              <Ionicons name="close" size={24} color={colors.ink} />
            </Pressable>
            <View style={[styles.searchBar, styles.searchBarModal]}>
              <Ionicons name="search" size={20} color={colors.muted} style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="البحث عن أصناف"
                placeholderTextColor={colors.faint}
                value={query}
                onChangeText={setQuery}
                returnKeyType="search"
                autoFocus
              />
            </View>
          </View>
          <ScrollView
            style={styles.searchResults}
            contentContainerStyle={{ paddingBottom: space.lg + insets.bottom }}
            keyboardShouldPersistTaps="handled">
            {searchResults.length > 0 ? (
              <View style={styles.content}>
                {searchResults.map((item) => renderProductRow(item))}
              </View>
            ) : (
              <AppText variant="body" tone="muted" style={styles.empty}>
                {q === "" ? "اكتب للبحث عن أصناف" : "لا توجد أصناف مطابقة للبحث"}
              </AppText>
            )}
          </ScrollView>
        </View>
      </Modal>
      <ScrollView
        ref={scrollRef}
        style={styles.container}
        contentContainerStyle={[styles.contentContainer, { paddingBottom: space.lg + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        onScroll={(e) => {
          scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
          syncActiveChip(
            e.nativeEvent.contentOffset.y,
            e.nativeEvent.contentSize.height,
            e.nativeEvent.layoutMeasurement.height,
          );
        }}
        onScrollBeginDrag={handleManualScroll}
        {...webWheelProps}>
        <View style={styles.heroWrap}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="عرض كل معلومات المطعم"
            style={styles.heroBgPressable}
            onPress={() => router.push({ pathname: "/shop/[slug]/info", params: { slug } })}>
            {shop.imageUrl ? (
              <Image
                source={{ uri: shop.imageUrl }}
                style={styles.heroBg}
                resizeMode="cover"
              />
            ) : (
              <View style={[styles.heroBg, styles.heroBgFallback]} />
            )}
          </Pressable>
          <View style={[styles.customHeader, { top: insets.top + space.xs, zIndex: 100 }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="العودة"
              style={styles.headerButton}
              onPress={() => router.back()}>
              <Ionicons name="chevron-forward" size={24} color={colors.ink} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="البحث"
              style={styles.headerButton}
              onPress={() => setShowSearch(true)}>
              <Ionicons name="search" size={24} color={colors.ink} />
            </Pressable>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="عرض كل معلومات المطعم"
            style={styles.shopHeader}
            onPress={() => router.push({ pathname: "/shop/[slug]/info", params: { slug } })}>
            <View style={styles.shopHeaderLeft}>
              {shop.imageUrl ? (
                <Image source={{ uri: shop.imageUrl }} style={styles.headerImage} />
              ) : (
                <EmojiTile emoji={shop.emoji} tint={SAGE_SOFT} size={48} />
              )}
              <View style={styles.shopPrepTime}>
                <Ionicons name="time-outline" size={16} color={colors.muted} />
                <AppText variant="caption" tone="ink" style={styles.shopValue}>
                  {shop.prepMinutes ? `${shop.prepMinutes} دقيقة` : "غير محدد"}
                </AppText>
              </View>
            </View>
            <View style={styles.shopHeaderInfo}>
              <View style={styles.shopHeaderTop}>
                <AppText variant="display" tone="ink" style={styles.shopTitle} numberOfLines={1}>
                  {shop.name}
                </AppText>
                {shop.description && (
                  <AppText variant="caption" tone="muted" style={styles.shopDescription} numberOfLines={2}>
                    {shop.description}
                  </AppText>
                )}
                <View style={styles.shopMeta}>
                  <ShopStatusBadge state={state} transparent />
                  <AppText variant="caption" tone="muted" style={styles.shopHours}>
                    {todayHoursLabel(shop, now)}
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
            </View>
            <View style={{ marginLeft: "auto", marginTop: space.xs }}>
              <Ionicons name="chevron-back" size={18} color={SAGE} />
            </View>
          </Pressable>
          </View>

        {isPharmacy ? renderPharmacyRequest() : renderMenu()}

        {addedItem && (
          <View style={styles.addedToast}>
            <AppText style={styles.addedToastText}>تم إضافة {addedItem} إلى السلة</AppText>
          </View>
        )}
        <View style={styles.bottomSpacer} />
      </ScrollView>
      <ShopClosedAlert
        visible={showClosedAlert}
        onDismiss={() => setShowClosedAlert(false)}
      />
      {count > 0 && (
          <Pressable
            style={[styles.confirmBar, { bottom: insets.bottom + 32 }]}
            onPress={() => router.push("/checkout")}
          accessibilityLabel="تأكيد الطلب">
          <AppText style={styles.confirmCount}>{count}</AppText>
          <AppText style={styles.confirmLabel}>تأكيد الطلب</AppText>
          <AppText style={styles.confirmPrice}>{formatPrice(subtotal)}</AppText>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: space.xxl },
   container: { flex: 1, backgroundColor: "#FFFFFF" },
  contentContainer: { paddingBottom: space.lg },
  customHeader: {
    position: "absolute",
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    paddingBottom: space.sm,
    backgroundColor: "transparent",
    zIndex: 50,
  },
  headerButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
    borderRadius: 22,
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 18,
    fontFamily: fonts.bold,
    color: colors.ink,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: WARM_BORDER,
  },
  searchIcon: {
    position: "absolute",
    right: space.md,
    zIndex: 1,
  },
  searchScreen: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  searchHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
    paddingBottom: space.sm,
    gap: space.sm,
  },
  searchBarModal: {
    flex: 1,
    paddingHorizontal: 0,
    borderBottomWidth: 0,
    backgroundColor: "transparent",
    position: "relative",
  },
  searchResults: {
    flex: 1,
  },
  searchInput: {
    flex: 1,
    minHeight: 44,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: WARM_BORDER,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingRight: 40,
    paddingLeft: space.md,
    fontSize: 15,
    color: colors.ink,
    textAlign: "right",
    outlineStyle: "none" as "solid",
  },
  heroWrap: {
    position: "relative",
    height: 190,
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
  heroBgPressable: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 190,
    width: "100%",
  },
  heroBgFallback: { backgroundColor: BURGUNDY },
  shopHeader: {
    position: "absolute",
    left: space.lg,
    right: space.lg,
    bottom: -65,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space.xs,
    padding: space.sm,
    backgroundColor: "#FFFFFF",
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: WARM_BORDER,
    zIndex: 2,
  },
  headerImage: { width: 80, height: 80, borderRadius: radius.md, borderWidth: 1, borderColor: WARM_BORDER },
  shopHeaderLeft: { alignItems: "flex-end", gap: space.xs },
  shopPrepTime: { flexDirection: "row", alignItems: "center", gap: 4, marginLeft: "auto" },
  shopHeaderInfo: { flex: 1 },
  shopHeaderTop: { flex: 1 },
  shopTitle: { fontSize: 20, lineHeight: 28, fontFamily: fonts.bold, color: colors.ink },
  shopDescription: { fontSize: 14, lineHeight: 20, color: colors.muted, marginTop: space.xs },
  shopMeta: { flexDirection: "row", alignItems: "center", gap: space.sm, marginTop: space.xs },
  shopValue: { color: colors.ink },
  shopHours: { color: colors.muted },
  shopRating: { marginTop: space.xs },
  menuContainer: {
    paddingTop: 80,
  },
   categoryBar: {
    position: "sticky",
    top: 0,
    zIndex: 99,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    paddingTop: space.sm,
    alignItems: "center",
    justifyContent: "space-between",
  },
  categoriesScrollWrapper: {
    flex: 1,
    alignSelf: "stretch",
    minWidth: 0,
    position: "relative",
    flexDirection: "row",
    alignItems: "center",
    overflow: "hidden",
  },
  categoriesScrollFrame: {
    flexGrow: 0,
    flexShrink: 0,
    alignSelf: "stretch",
    justifyContent: "center",
  },
  categoriesScroll: {
    flex: 1,
    minWidth: 0,
  },
   categoriesScrollContent: {
    gap: space.xs,
    paddingBottom: 4, // space for indicator
  },
  categoryChip: {
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    backgroundColor: "transparent",
  },
  categoryChipActive: {},
  categoryChipLabel: {
    position: "relative",
    justifyContent: "center",
  },
  categoryChipText: {
    fontSize: 14,
    fontFamily: fonts.regular,
    color: colors.muted,
  },
  categoryChipTextActive: {
    color: colors.ink,
    fontFamily: fonts.bold,
  },
  categoryChipTextBold: {
    fontFamily: fonts.bold,
  },
  categoryChipTextSizer: {
    opacity: 0,
  },
  categoryChipTextOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
   drawerBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
   },
   drawerSheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
  },
  drawerHandle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: WARM_BORDER,
    marginBottom: space.md,
  },
  drawerTitle: {
    marginBottom: space.sm,
  },
  drawerList: {
    maxHeight: 360,
  },
  drawerItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: space.md,
    borderBottomWidth: 1,
    borderBottomColor: WARM_BORDER,
  },
  drawerItemName: {
    flex: 1,
  },
  categoryUnderlineTrack: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 5,
    backgroundColor: "#3D0F18",
    borderRadius: 2.5,
    justifyContent: "center",
  },
  categoryUnderline: {
    height: 3,
    backgroundColor: BURGUNDY,
    borderRadius: 1.5,
  },
  drawerTrigger: {
    paddingRight: space.xs,
    paddingLeft: space.sm,
    paddingVertical: space.xs,
  },
   categoryWrapper: {
    marginHorizontal: space.lg,
    marginTop: space.sm,
    borderRadius: radius.md,
    overflow: "hidden",
    shadowColor: "#3A2A1A",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
   content: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    padding: space.sm,
  },
   categoryTitle: {
    paddingHorizontal: space.md,
    paddingTop: space.md,
    paddingBottom: space.xs,
    fontSize: 20,
    fontFamily: fonts.bold,
  },
   productCard: {
    width: "50%",
    borderRadius: radius.md,
    padding: space.sm,
    marginBottom: space.sm,
    gap: space.xs,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardPrice: { flex: 1 },
   imageWrap: {
    width: "100%",
    aspectRatio: 1,
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: WARM_BORDER,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  imageAction: {
    position: "absolute",
    bottom: space.xs,
  },
  imageActionLeft: { left: space.xs },
  imageActionRight: { right: space.xs },
   info: { gap: 0, flex: 1, justifyContent: "flex-start" },
  name: { fontSize: 15, fontFamily: fonts.bold, color: colors.ink },
  desc: { fontSize: 13, color: colors.muted, marginTop: 2 },
  priceColumn: { alignItems: "center", marginRight: space.sm },
  addButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: BURGUNDY,
    alignItems: "center",
    justifyContent: "center",
  },
  addIcon: { fontSize: 18, lineHeight: 18 },
  arrowButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: BURGUNDY,
    alignItems: "center",
    justifyContent: "center",
  },
   thumb: { width: "100%", height: "100%", borderRadius: radius.sm },
   emojiFill: { width: "100%", height: "100%", alignItems: "center", justifyContent: "center", backgroundColor: SAGE_SOFT },
   emojiText: { fontSize: 40 },
  divider: { height: 1, backgroundColor: "#F0F0F0", marginHorizontal: space.lg },
  empty: { textAlign: "center", paddingVertical: space.lg },
  menuList: { gap: 1 },
  bottomSpacer: { height: space.lg },
  confirmBar: {
    position: "absolute",
    bottom: 12,
    left: "5%",
    right: "5%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    backgroundColor: "rgb(242, 106, 27)",
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: WARM_BORDER,
    elevation: 8,
    zIndex: 40,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  confirmCount: { color: "#fff", fontFamily: fonts.bold, fontSize: 18, backgroundColor: "rgba(255,255,255,0.2)", paddingHorizontal: 8, borderRadius: radius.pill },
  confirmLabel: { color: "#fff", fontFamily: fonts.bold, fontSize: 18 },
  confirmPrice: { color: "#fff", fontFamily: fonts.bold, fontSize: 18 },
  addedToast: {
    position: "absolute",
    bottom: space.lg,
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 30,
  },
  addedToastText: {
    backgroundColor: BURGUNDY,
    color: "#fff",
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: radius.pill,
    fontSize: 14,
    fontWeight: "700",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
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
  requestCard: {
    padding: space.md,
    gap: space.sm,
    backgroundColor: colors.background,
  },
  requestTitle: { fontSize: 18, fontFamily: fonts.bold, color: colors.ink },
  requestHint: { fontSize: 14, color: colors.muted, lineHeight: 22 },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  requestInput: {
    flex: 1,
    minHeight: 44,
    fontSize: 15,
    color: colors.ink,
    textAlign: "right",
  },
  cameraButton: { padding: space.xs },
  previewWrap: {
    position: "relative",
    alignSelf: "center",
    width: 140,
    height: 140,
    borderRadius: radius.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  previewImage: { width: "100%", height: "100%" },
  removeButton: {
    position: "absolute",
    top: space.xs,
    right: space.xs,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(255,255,255,0.9)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  successCard: {
    alignItems: "center",
    paddingVertical: space.xxl,
    backgroundColor: colors.background,
  },
  successIcon: { marginBottom: space.md },
  successTitle: { fontSize: 18, fontFamily: fonts.bold, color: colors.successInk },
  successText: { fontSize: 14, color: colors.muted, textAlign: "center", marginHorizontal: space.lg },
  submitButton: {
    marginTop: space.sm,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: space.md,
  },
  submitButtonDisabled: { opacity: 0.5 },
  submitLabel: { fontSize: 16, fontFamily: fonts.bold, color: colors.onPrimary },
});
