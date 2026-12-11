import type { FunctionReturnType } from "convex/server";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, useWindowDimensions } from "react-native";
import type { api } from "@/convex/_generated/api";
import { colors, radius, space } from "@/theme";

type Banner = FunctionReturnType<typeof api.home.home>["banners"][number];

const MAX_WIDTH = 520;
const PEEK = 28;

function open({ link }: Banner) {
  switch (link.kind) {
    case "shop":
      return router.push({ pathname: "/shop/[id]", params: { id: link.shopId } });
    case "section":
      return router.push({ pathname: "/home-section/[id]", params: { id: link.sectionId } });
    case "none":
      return;
    default: {
      const _exhaustive: never = link;
      return _exhaustive;
    }
  }
}

export function BannerCarousel({ banners }: { banners: Banner[] }) {
  const { width } = useWindowDimensions();
  if (banners.length === 0) return null;
  const pageWidth = Math.min(MAX_WIDTH, width - space.lg * 2 - (banners.length > 1 ? PEEK : 0));
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={pageWidth + space.md}
      decelerationRate="fast"
      disableIntervalMomentum
      contentContainerStyle={styles.row}
      style={styles.bleed}>
      {banners.map((banner, index) => (
        <Pressable
          key={banner._id}
          accessibilityRole={banner.link.kind === "none" ? "image" : "link"}
          accessibilityLabel={`عرض ${index + 1} من ${banners.length}`}
          disabled={banner.link.kind === "none"}
          onPress={() => open(banner)}
          style={({ pressed }) => [styles.slide, { width: pageWidth }, pressed && styles.pressed]}>
          <Image source={banner.imageUrl} contentFit="cover" transition={150} accessibilityIgnoresInvertColors style={StyleSheet.absoluteFill} />
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bleed: { marginHorizontal: -space.lg },
  row: { gap: space.md, paddingHorizontal: space.lg },
  slide: { aspectRatio: 2, borderRadius: radius.lg, overflow: "hidden", backgroundColor: colors.border },
  pressed: { opacity: 0.9 },
});
