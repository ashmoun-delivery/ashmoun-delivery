import { useQuery } from "convex/react";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { api } from "@/convex/_generated/api";
import { AppText } from "@/components/app-text";
import { CART_BAR_SPACE, CartBar } from "@/components/cart-bar";
import { BannerCarousel } from "@/components/home/banner-carousel";
import { DeliveryPausedBanner } from "@/components/home/delivery-paused-banner";
import { HomeHeader, HomeStatusBar } from "@/components/home/home-header";
import { LiveOrderBanner } from "@/components/home/live-order-banner";
import { OrderAgainStrip } from "@/components/home/order-again-strip";
import { SectionRail } from "@/components/home/section-rail";
import { PhotoBox } from "@/components/photo-box";
import { Skeleton } from "@/components/skeleton";
import { useNow } from "@/lib/use-now";
import { radius, space } from "@/theme";

export default function Home() {
  const now = useNow();
  const categories = useQuery(api.catalog.categories);
  const home = useQuery(api.home.home);

  return (
    <View style={styles.screen}>
      <HomeStatusBar />
      {home === undefined || categories === undefined ? (
        <>
          <HomeHeader />
          <HomeSkeleton />
        </>
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.list}>
            <View style={styles.top}>
              <HomeHeader />
            </View>
            <DeliveryPausedBanner />
            <LiveOrderBanner />
            <BannerCarousel banners={home.banners} />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.circles}
              style={styles.bleed}>
              {categories.map((c) => (
                <Pressable
                  key={c._id}
                  accessibilityRole="link"
                  onPress={() => router.push({ pathname: "/category/[id]", params: { id: c._id } })}
                  style={({ pressed }) => [styles.category, pressed && styles.pressed]}>
                  <PhotoBox imageUrl={c.imageUrl} size={64} style={styles.circle} />
                  <AppText variant="caption" numberOfLines={1}>
                    {c.name}
                  </AppText>
                </Pressable>
              ))}
            </ScrollView>
            <OrderAgainStrip />
            {home.sections.map((section) => (
              <SectionRail key={section._id} section={section} now={now} />
            ))}
          </ScrollView>
          <CartBar />
        </>
      )}
    </View>
  );
}

function HomeSkeleton() {
  return (
    <View style={styles.list} accessibilityLabel="بيحمل" aria-busy>
      <Skeleton height={160} radius={radius.lg} />
      <View style={styles.circles}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} width={64} height={64} radius={32} />
        ))}
      </View>
      <Skeleton width={120} height={24} />
      <View style={styles.circles}>
        {[0, 1].map((i) => (
          <Skeleton key={i} width={150} height={150} radius={radius.md} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { padding: space.lg, paddingBottom: CART_BAR_SPACE, gap: space.lg },
  top: { marginHorizontal: -space.lg, marginTop: -space.lg },
  pressed: { opacity: 0.85 },
  bleed: { marginHorizontal: -space.lg },
  circles: { flexDirection: "row", gap: space.md, paddingHorizontal: space.lg },
  category: { width: 72, alignItems: "center", gap: space.xs },
  circle: { borderRadius: 32 },
});
