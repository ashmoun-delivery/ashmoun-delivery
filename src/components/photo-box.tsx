import { Image } from "expo-image";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, radius } from "@/theme";

type Props = {
  imageUrl?: string;
  /** Square side. Leave it out and pass `style` for other shapes, such as a wide cover. */
  size?: number;
  style?: StyleProp<ViewStyle>;
};

export function PhotoBox({ imageUrl, size, style }: Props) {
  return (
    <View style={[styles.box, size !== undefined && { width: size, height: size }, style]}>
      {imageUrl === undefined ? null : (
        <Image
          source={imageUrl}
          contentFit="cover"
          transition={150}
          accessibilityIgnoresInvertColors
          style={StyleSheet.absoluteFill}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.md, overflow: "hidden", backgroundColor: colors.border },
});
