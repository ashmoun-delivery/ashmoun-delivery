import { AppText } from "@/components/app-text";
import { EmojiTile } from "@/components/emoji-tile";
import { shopState, ShopStatusBadge, todayHoursLabel } from "@/components/shop-status";
import { Unavailable } from "@/components/unavailable";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useCart } from "@/lib/cart";
import { useNow } from "@/lib/use-now";
import { colors, fonts, formatPrice, radius, space } from "@/theme";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAction, useMutation, useQuery } from "convex/react";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  TouchableOpacity,
  useWindowDimensions,
} from "react-native";
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const BURGUNDY = "#6E2433";
const PAPER = "#FBF3E7";
const CREAM = "#F3E7D3";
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
  const [addedItem, setAddedItem] = useState<string | null>(null);
  const [selectedCategoryIndex, setSelectedCategoryIndex] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  
  // Animated indicator for category selection
  const indicatorX = useSharedValue(0);
  const indicatorWidth = useSharedValue(0);
  const chipLayouts = useSharedValue<Record<number, { x: number; width: number }>>({});
  const scrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const categoryRefs = useRef<Record<string, React.ElementRef<typeof View>>>({});
  const categoryBarRef = useRef<React.ElementRef<typeof View>>(null);
  const scrollOffsetRef = useRef(0);
  const [scrollTarget, setScrollTarget] = useState<string | null>(null);
  const [scrollTick, setScrollTick] = useState(0);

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
          scroll.scrollTo({ y: Math.max(0, contentY - barH), animated: true });
        });
      });
    });
  }, [scrollTick, scrollTarget]);

  // Bottom-sheet slide-up animation (backdrop stays put, only the sheet moves)
  const { height: windowHeight } = useWindowDimensions();
  const sheetY = useSharedValue(windowHeight);
  useEffect(() => {
    sheetY.value = drawerOpen ? withTiming(0, { duration: 300 }) : windowHeight;
  }, [drawerOpen, windowHeight]);

  // Update indicator when the selected chip changes
  useEffect(() => {
    const layout = chipLayouts.value[selectedCategoryIndex];
    if (layout) {
      indicatorX.value = withTiming(layout.x, { duration: 250 });
      indicatorWidth.value = withTiming(layout.width, { duration: 250 });
    }
  }, [data?.sections, selectedCategoryIndex]);

  const [imageUri, setImageUri] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const createRequest = useMutation(api.pharmacyRequests.create);
  const uploadImageAction = useAction(api.pharmacyRequests.uploadImage);

  const pickImage = useCallback(async (source: "camera" | "library" = "library") => {
    if (source === "camera") {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (permission.granted !== true) {
        Alert.alert("لا يمكن الوصول للكاميرا", "الرجاء منح إذن الكاميرا من إعدادات الجهاز.");
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
      });
      if (!result.canceled && result.assets[0]) setImageUri(result.assets[0].uri);
    } else {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (permission.granted !== true) {
        Alert.alert("لا يمكن الوصول للمعرض", "الرجاء منح إذن المعرض من إعدادات الجهاز.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
      });
      if (!result.canceled && result.assets[0]) setImageUri(result.assets[0].uri);
    }
  }, []);

  const submitRequest = useCallback(
    async (shopId: Id<"shops">) => {
      if (submitting) return;
      const hasImage = imageUri !== null;
      const text = description.trim();
      if (!hasImage && text.length === 0) {
        Alert.alert("الرجاء كتابة ما تحتاجه أو رفع صورة");
        return;
      }
      setSubmitting(true);
      try {
        let imageStorageId: Id<"_storage"> | undefined;
        if (hasImage && imageUri) {
          const response = await fetch(imageUri);
          const arrayBuffer = await response.arrayBuffer();
          const bytes = new Uint8Array(arrayBuffer);
          let binary = "";
          for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
          }
          const imageBase64 = btoa(binary);
          const blob = await response.blob();
          imageStorageId = await uploadImageAction({
            imageBase64,
            imageMimeType: blob.type ?? "image/jpeg",
          });
        }
        await createRequest({
          shopId,
          description: text,
          imageStorageId,
        });
        setSubmitted(true);
      } catch (error) {
        Alert.alert(
          "فشل الإرسال",
          error instanceof Error ? error.message : "حاول مرة أخرى لاحقًا",
        );
      } finally {
        setSubmitting(false);
      }
    },
    [submitting, imageUri, description, createRequest, uploadImageAction],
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

  const addedTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (addedTimeout.current) clearTimeout(addedTimeout.current);
    },
    [],
  );

  const addToCart = useCallback(
    (shopId: Id<"shops">, shopName: string, item: Product, shop: { hours: any; paused: boolean }) => {
      const hasRequired = item.optionGroups.some((g) => g.min > 0);
      if (hasRequired || !item.available) {
        router.push({ pathname: "/product/[id]", params: { id: item._id } });
        return;
      }
      const state = shopState(shop, Date.now());
      if (state !== "open") {
        Alert.alert(
          "المحل مغلق",
          state === "paused"
            ? "المحل متوقف عن استقبال الطلبات مؤقتًا"
            : "المحل مغلق حاليًا، لا يمكن إضافة أصناف إلى السلة",
        );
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

  const renderProductRow = (item: Product) => {
    const hasRequired = item.optionGroups.some((g) => g.min > 0);

    return (
      <Pressable
        key={item._id}
        accessibilityRole="link"
        disabled={!item.available}
        onPress={() =>
          !item.available || hasRequired
            ? router.push({ pathname: "/product/[id]", params: { id: item._id } })
            : null
        }
        style={styles.productRow}>
        {/* Right section – product image */}
        <View style={styles.imageWrap}>
          {item.imageUrl ? (
            <Image source={{ uri: item.imageUrl }} style={styles.thumb} resizeMode="contain" />
          ) : (
            <EmojiTile emoji={item.emoji} tint={shop.tint} size={THUMB_SIZE} />
          )}
        </View>
        {/* Middle section – product information */}
        <View style={styles.info}>
          <AppText variant="subtitle" tone="ink" style={styles.name} numberOfLines={2}>
            {item.name}
          </AppText>
          {item.description ? (
            <AppText variant="caption" tone="muted" style={styles.desc} numberOfLines={2}>
              {item.description}
            </AppText>
          ) : null}
        </View>
        {/* Left section – add to cart */}
        <View style={styles.priceColumn}>
          <Pressable
            style={styles.addButton}
            accessibilityRole="button"
            accessibilityLabel={`إضافة ${item.name}`}
            disabled={!item.available}
            onPress={(e) => {
              e.stopPropagation();
              addToCart(shop._id, shop.name, item, shop);
            }}>
            <AppText variant="subtitle" tone="onPrimary" style={styles.addIcon}>
              +
            </AppText>
          </Pressable>
        </View>
      </Pressable>
    );
  };

  const renderCategory = (section: Section) => {
    return (
      <View key={section._id} style={styles.categoryWrapper}>
        <View style={styles.content}>
          {section.products.map((item) => renderProductRow(item))}
        </View>
      </View>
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
          <View style={styles.categoriesScrollWrapper}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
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
                  onLayout={(e) => {
                    const { x, width } = e.nativeEvent.layout;
                    chipLayouts.value = { ...chipLayouts.value, [index]: { x, width } };
                  }}
                  style={[
                    styles.categoryChip,
                    index === selectedCategoryIndex && styles.categoryChipActive,
                  ]}
                  onPress={() => {
                    setSelectedCategoryIndex(index);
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
                </Pressable>
              ))}

              {/* Dark track behind the indicator so the line looks connected */}
              <Animated.View style={[
                styles.indicatorTrack,
                {
                  transform: [{ translateX: indicatorX }],
                  width: indicatorWidth,
                },
              ]} />

              {/* Animated indicator line - inside content so it scrolls with chips */}
              <Animated.View style={[
                styles.indicator,
                {
                  transform: [{ translateX: indicatorX }],
                  width: indicatorWidth,
                },
              ]} />
            </ScrollView>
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
                        setSelectedCategoryIndex(index);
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
    const disabled = submitting || (imageUri === null && description.trim().length === 0);
    if (submitted) {
      return (
        <View style={styles.successCard}>
          <Ionicons name="checkmark-circle" size={48} color={colors.success} style={styles.successIcon} />
          <AppText variant="subtitle" tone="success" style={styles.successTitle}>
            تم إرسال طلبك
          </AppText>
          <AppText variant="caption" tone="muted" style={styles.successText}>
            طلبك إلى {shop.name} قيد الانتظار، وسيتم التواصل معك لتحديد موعد التوصيل.
          </AppText>
        </View>
      );
    }
    return (
      <View style={styles.requestCard}>
        <AppText variant="subtitle" tone="ink" style={styles.requestTitle}>
          أرسل طلبك إلى {shop.name}
        </AppText>
        <AppText variant="caption" tone="muted" style={styles.requestHint}>
          اكتب ما تحتاجه أو ارفق صورة للروشتة الطبية.
        </AppText>
        <View style={styles.inputWrap}>
          <TextInput
            style={styles.requestInput}
            placeholder="اكتب ما تحتاجه ..."
            value={description}
            onChangeText={setDescription}
            returnKeyType="done"
            blurOnSubmit={false}
          />
          <Pressable style={styles.cameraButton} accessibilityLabel="إرفاق صورة" onPress={() => pickImage()}>
            <Ionicons name="camera" size={20} color={colors.primary} />
          </Pressable>
        </View>
        {imageUri !== null && (
          <View style={styles.previewWrap}>
            <Image source={{ uri: imageUri }} style={styles.previewImage} resizeMode="cover" />
            <Pressable style={styles.removeButton} accessibilityLabel="إزالة الصورة" onPress={() => setImageUri(null)}>
              <Ionicons name="close" size={20} color={colors.ink} />
            </Pressable>
          </View>
        )}
        <Pressable
          style={[styles.submitButton, disabled && styles.submitButtonDisabled]}
          accessibilityRole="button"
          disabled={disabled}
          onPress={() => submitRequest(shop._id)}>
          <AppText variant="subtitle" tone="onPrimary" style={styles.submitLabel}>
            {submitting ? "جارٍ الإرسال..." : "إرسال الطلب"}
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
    <>
      <ScrollView
        ref={scrollRef}
        style={styles.container}
        contentContainerStyle={[styles.contentContainer, { paddingBottom: space.lg + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        onScroll={(e) => { scrollOffsetRef.current = e.nativeEvent.contentOffset.y; }}>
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
          <View style={[styles.customHeader, { top: insets.top, zIndex: 100 }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="العودة"
              style={styles.headerButton}
              onPress={() => router.back()}>
              <Ionicons name="chevron-back" size={24} color={colors.ink} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={showSearch ? "إغلاق البحث" : "البحث"}
              style={styles.headerButton}
              onPress={() => setShowSearch(!showSearch)}>
              <Ionicons name={showSearch ? "close" : "search"} size={24} color={colors.ink} />
            </Pressable>
          </View>
          {showSearch && (
            <View style={styles.searchBar}>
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
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="عرض كل معلومات المطعم"
            style={styles.shopHeader}
            onPress={() => router.push({ pathname: "/shop/[slug]/info", params: { slug } })}>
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
            <Ionicons name="chevron-back" size={18} color={SAGE} />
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
    </>
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: space.xxl },
  container: { flex: 1, backgroundColor: colors.background },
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
    backgroundColor: "#fff",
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
  searchIcon: { marginLeft: space.xs },
  searchInput: {
    flex: 1,
    minHeight: 44,
    backgroundColor: PAPER,
    borderWidth: 1,
    borderColor: WARM_BORDER,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingRight: space.lg,
    paddingLeft: space.md,
    fontSize: 15,
    color: colors.ink,
    textAlign: "right",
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
  heroBgFallback: { backgroundColor: BURGUNDY },
  shopHeader: {
    position: "absolute",
    left: space.lg,
    right: space.lg,
    bottom: -60,
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    padding: space.lg,
    backgroundColor: PAPER,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: WARM_BORDER,
    borderBottomWidth: 0,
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
  menuContainer: {
    paddingTop: space.xxl + 40,
  },
  categoryBar: {
    position: "sticky",
    top: 0,
    zIndex: 99,
    backgroundColor: colors.background,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    paddingTop: space.sm + 16, // safe area top
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  categoriesScrollWrapper: {
    flex: 1,
    position: "relative",
    flexDirection: "row",
    alignItems: "center",
  },
  categoriesScroll: {
    flex: 1,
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
    backgroundColor: "rgba(31, 26, 23, 0.45)",
    justifyContent: "flex-end",
  },
  drawerSheet: {
    backgroundColor: PAPER,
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
  indicatorTrack: {
    position: "absolute",
    bottom: 0,
    left: 0,
    height: 5,
    backgroundColor: "#3D0F18",
    borderRadius: 2.5,
  },
  indicator: {
    position: "absolute",
    bottom: 1,
    left: 0,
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
    backgroundColor: PAPER,
    marginHorizontal: space.lg,
    marginTop: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: WARM_BORDER,
    overflow: "hidden",
    shadowColor: "#3A2A1A",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  content: { backgroundColor: PAPER },
  productRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    backgroundColor: PAPER,
    borderBottomWidth: 1,
    borderBottomColor: WARM_BORDER,
  },
  imageWrap: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    backgroundColor: SAGE_SOFT,
    borderWidth: 1,
    borderColor: WARM_BORDER,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: space.sm,
  },
  info: { flex: 1, textAlign: "right", marginHorizontal: space.sm },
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
    marginTop: space.xs,
  },
  addIcon: { fontSize: 18, lineHeight: 18 },
  thumb: { width: THUMB_SIZE, height: THUMB_SIZE, borderRadius: radius.sm },
  divider: { height: 1, backgroundColor: "#F0F0F0", marginHorizontal: space.lg },
  empty: { textAlign: "center", paddingVertical: space.lg },
  menuList: { gap: 1 },
  bottomSpacer: { height: space.lg },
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
    padding: space.lg,
    gap: space.md,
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
