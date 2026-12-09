import { Image } from "expo-image";
import { useState } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { radius } from "@/theme";
import { AppText } from "./app-text";

type Props = {
  imageUrl?: string;
  emoji: string;
  tint: string;
  /** Square side. Leave it out and pass `style` for other shapes, such as a wide cover. */
  size?: number;
  emojiSize?: number;
  style?: StyleProp<ViewStyle>;
};

export function PhotoBox({ imageUrl, emoji, tint, size, emojiSize, style }: Props) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showPhoto = imageUrl !== undefined && imageUrl !== failedUrl;
  const glyph = emojiSize ?? (size ? size * 0.5 : 40);
  return (
    <View style={[styles.box, { backgroundColor: tint }, size !== undefined && { width: size, height: size }, style]}>
      {showPhoto ? (
        <Image
          source={imageUrl}
          contentFit="cover"
          transition={150}
          accessibilityIgnoresInvertColors
          onError={() => setFailedUrl(imageUrl)}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <AppText style={{ fontSize: glyph, lineHeight: glyph * 1.4 }}>{emoji}</AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.md, alignItems: "center", justifyContent: "center", overflow: "hidden" },
});
