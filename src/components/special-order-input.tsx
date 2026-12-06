import { colors, fonts, radius, space } from "@/theme";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as ImagePicker from "expo-image-picker";
import { Platform, Pressable, StyleSheet, TextInput, View, Image, Alert } from "react-native";
import { AppText } from "./app-text";

export type SpecialOrderImage = {
  uri: string;
  base64: string | null;
  mimeType: string | null;
} | null;

type Props = {
  description: string;
  onChangeDescription: (text: string) => void;
  image: SpecialOrderImage;
  onChangeImage: (image: SpecialOrderImage) => void;
  maxLength?: number;
};

// The shared "three ways to ask" input: type it, send a photo from the gallery,
// or capture one with the camera. Used by the cart's special-order tab and by
// pharmacy shops so both behave identically.
export function SpecialOrderInput({
  description,
  onChangeDescription,
  image,
  onChangeImage,
  maxLength = 500,
}: Props) {
  function applyResult(result: ImagePicker.ImagePickerResult) {
    if (result.canceled) return;
    const asset = result.assets[0];
    if (!asset) return;
    onChangeImage({
      uri: asset.uri,
      base64: asset.base64 ?? null,
      mimeType: asset.mimeType ?? "image/jpeg",
    });
  }

  async function openPicker(source: "camera" | "library") {
    try {
      if (source === "camera") {
        // On web the browser must open the camera prompt in the same user
        // gesture as the press, so skip the (no-op) permission request there.
        if (Platform.OS !== "web") {
          const permission = await ImagePicker.requestCameraPermissionsAsync();
          if (!permission.granted) {
            Alert.alert("لا يمكن الوصول للكاميرا", "الرجاء منح إذن الكاميرا من إعدادات الجهاز.");
            return;
          }
        }
        const result = await ImagePicker.launchCameraAsync({
          mediaTypes: ["images"],
          allowsEditing: true,
          aspect: [4, 3],
          quality: 0.7,
          base64: true,
        });
        applyResult(result);
        return;
      }

      if (Platform.OS !== "web") {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          Alert.alert("لا يمكن الوصول للمعرض", "الرجاء منح إذن المعرض من إعدادات الجهاز.");
          return;
        }
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
        base64: true,
      });
      applyResult(result);
    } catch {
      Alert.alert("تعذر فتح الصور", "حاول مرة أخرى.");
    }
  }

  return (
    <View style={styles.wrap}>
      <AppText variant="caption" tone="muted">
        اكتب ما تحتاجه
      </AppText>
      <TextInput
        placeholder="مثال: روشتة، دواء بدون وصفة، مقاس كبير، لون أحمر"
        placeholderTextColor={colors.placeholder}
        value={description}
        onChangeText={onChangeDescription}
        multiline
        maxLength={maxLength}
        underlineColorAndroid="transparent"
        style={styles.textarea}
      />
      <AppText variant="caption" tone="muted" style={styles.count}>
        {description.length}/{maxLength}
      </AppText>

      <AppText variant="caption" tone="muted" style={styles.imageHint}>
        أو أرسل صورة للطلب
      </AppText>
      <View style={styles.imageRow}>
        <Pressable
          onPress={() => openPicker("library")}
          accessibilityRole="button"
          accessibilityLabel="إرسال صورة من المعرض"
          style={styles.imageOption}>
          <Ionicons name="image" size={20} color={colors.primary} />
          <AppText variant="caption" tone="primary" style={styles.optionText}>
            من المعرض
          </AppText>
        </Pressable>
        <Pressable
          onPress={() => openPicker("camera")}
          accessibilityRole="button"
          accessibilityLabel="التقاط صورة بالكاميرا"
          style={styles.imageOption}>
          <Ionicons name="camera" size={20} color={colors.primary} />
          <AppText variant="caption" tone="primary" style={styles.optionText}>
            التقط صورة
          </AppText>
        </Pressable>
      </View>

      {image ? (
        <View style={styles.previewWrap}>
          <Image source={{ uri: image.uri }} style={styles.preview} resizeMode="cover" />
          <Pressable
            onPress={() => onChangeImage(null)}
            accessibilityRole="button"
            accessibilityLabel="إزالة الصورة"
            style={styles.removeButton}>
            <Ionicons name="close" size={18} color={colors.onPrimary} />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs },
  textarea: {
    minHeight: 140,
    textAlignVertical: "top",
    color: colors.ink,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    fontFamily: fonts.medium,
    fontSize: 15,
    backgroundColor: colors.surface,
  },
  count: { textAlign: "right", fontSize: 12, color: colors.faint },
  imageHint: { marginTop: space.sm },
  imageRow: { flexDirection: "row", gap: space.sm },
  imageOption: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.xs,
    paddingVertical: space.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  optionText: { fontSize: 14, color: colors.primary },
  previewWrap: {
    position: "relative",
    alignSelf: "center",
    width: 160,
    height: 160,
    marginTop: space.xs,
    borderRadius: radius.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  preview: { width: "100%", height: "100%" },
  removeButton: {
    position: "absolute",
    top: space.xs,
    right: space.xs,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.danger,
    alignItems: "center",
    justifyContent: "center",
  },
});
