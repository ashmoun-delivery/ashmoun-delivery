"use client";

import { AppText } from "@/components/app-text";
import { colors, radius, space } from "@/theme";
import { useEffect, useState } from "react";
import { Image, Modal, Pressable, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const MIN_SCALE = 1;
const MAX_SCALE = 5;
const DOUBLE_TAP_SCALE = 2.5;

function clamp(value: number, min: number, max: number) {
  "worklet";
  return Math.min(Math.max(value, min), max);
}

// How far the (contained) image can be panned before its edge would leave the
// viewport. 0 while the image fits, so a single finger can't drag it around.
function maxOffset(content: number, viewport: number, scale: number) {
  "worklet";
  return Math.max(0, (content * scale - viewport) / 2);
}

type ZoomCanvasProps = { uri: string };

function ZoomCanvas({ uri }: ZoomCanvasProps) {
  const insets = useSafeAreaInsets();
  const [zoomPercent, setZoomPercent] = useState(100);
  const [container, setContainer] = useState({ width: 0, height: 0 });
  const [intrinsic, setIntrinsic] = useState<{ width: number; height: number } | null>(null);

  const scale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const startScale = useSharedValue(1);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const viewW = useSharedValue(0);
  const viewH = useSharedValue(0);
  const baseW = useSharedValue(0);
  const baseH = useSharedValue(0);

  // Intrinsic size lets us clamp panning to the visible (contained) image
  // instead of the whole screen.
  useEffect(() => {
    Image.getSize(uri, (width, height) => setIntrinsic({ width, height }), () => setIntrinsic(null));
  }, [uri]);

  useEffect(() => {
    if (container.width === 0 || container.height === 0) return;
    const fit = intrinsic
      ? Math.min(container.width / intrinsic.width, container.height / intrinsic.height)
      : 1;
    baseW.value = intrinsic ? intrinsic.width * fit : container.width;
    baseH.value = intrinsic ? intrinsic.height * fit : container.height;
  }, [container, intrinsic, baseW, baseH]);

  function onLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    viewW.value = width;
    viewH.value = height;
    setContainer({ width, height });
  }

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  const pinch = Gesture.Pinch()
    .onStart(() => {
      startScale.value = scale.value;
      startX.value = translateX.value;
      startY.value = translateY.value;
    })
    .onUpdate((event) => {
      const next = clamp(startScale.value * event.scale, MIN_SCALE, MAX_SCALE);
      const ratio = next / startScale.value;
      const focalX = event.focalX - viewW.value / 2;
      const focalY = event.focalY - viewH.value / 2;
      const limitX = maxOffset(baseW.value, viewW.value, next);
      const limitY = maxOffset(baseH.value, viewH.value, next);
      translateX.value = clamp(startX.value * ratio + focalX * (1 - ratio), -limitX, limitX);
      translateY.value = clamp(startY.value * ratio + focalY * (1 - ratio), -limitY, limitY);
      scale.value = next;
    })
    .onEnd(() => {
      runOnJS(setZoomPercent)(Math.round(scale.value * 100));
    });

  const pan = Gesture.Pan()
    .onStart(() => {
      startX.value = translateX.value;
      startY.value = translateY.value;
    })
    .onUpdate((event) => {
      const limitX = maxOffset(baseW.value, viewW.value, scale.value);
      const limitY = maxOffset(baseH.value, viewH.value, scale.value);
      translateX.value = clamp(startX.value + event.translationX, -limitX, limitX);
      translateY.value = clamp(startY.value + event.translationY, -limitY, limitY);
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .maxDelay(250)
    .onEnd((_event, success) => {
      if (!success) return;
      const next = scale.value > 1.05 ? 1 : DOUBLE_TAP_SCALE;
      scale.value = withTiming(next, { duration: 180 });
      translateX.value = withTiming(0, { duration: 180 });
      translateY.value = withTiming(0, { duration: 180 });
      runOnJS(setZoomPercent)(Math.round(next * 100));
    });

  function animateTo(target: number) {
    const next = clamp(target, MIN_SCALE, MAX_SCALE);
    const limitX = Math.max(0, (baseW.value * next - viewW.value) / 2);
    const limitY = Math.max(0, (baseH.value * next - viewH.value) / 2);
    scale.value = withTiming(next, { duration: 180 });
    translateX.value = withTiming(clamp(translateX.value, -limitX, limitX), { duration: 180 });
    translateY.value = withTiming(clamp(translateY.value, -limitY, limitY), { duration: 180 });
    setZoomPercent(Math.round(next * 100));
  }

  const zoomed = zoomPercent > 100;

  return (
    <View style={styles.canvas} onLayout={onLayout}>
      <GestureDetector gesture={Gesture.Simultaneous(pinch, pan, doubleTap)} touchAction="none">
        <Animated.Image source={{ uri }} style={[styles.image, animatedStyle]} resizeMode="contain" />
      </GestureDetector>

      {zoomPercent === 100 ? (
        <View style={[styles.hint, { top: insets.top + space.sm }]}>
          <AppText variant="caption" style={styles.hintText}>
            قرّب بإصبعين أو اضغط مرتين للتكبير
          </AppText>
        </View>
      ) : null}

      <View style={[styles.controls, { bottom: insets.bottom + space.lg }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="تصغير"
          disabled={!zoomed}
          onPress={() => animateTo(scale.value / 1.5)}
          style={[styles.controlButton, !zoomed && styles.controlDisabled]}>
          <AppText style={styles.controlText}>−</AppText>
        </Pressable>
        <AppText variant="caption" tone="onPrimary" style={styles.zoomLabel}>
          {zoomPercent}%
        </AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="تكبير"
          disabled={scale.value >= MAX_SCALE && zoomPercent >= MAX_SCALE * 100}
          onPress={() => animateTo(scale.value * 1.5)}
          style={styles.controlButton}>
          <AppText style={styles.controlText}>+</AppText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="إعادة الضبط"
          disabled={!zoomed}
          onPress={() => animateTo(1)}
          style={[styles.controlButton, styles.resetButton, !zoomed && styles.controlDisabled]}>
          <AppText style={styles.resetText}>إعادة الضبط</AppText>
        </Pressable>
      </View>
    </View>
  );
}

type ImageLightboxProps = {
  visible: boolean;
  uri?: string | null;
  onClose: () => void;
};

// Full-screen viewer: pinch / double-tap to zoom, drag to pan, and +/- buttons
// for devices without a pinch gesture (desktop web, accessibility).
export function ImageLightbox({ visible, uri, onClose }: ImageLightboxProps) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        {visible && uri ? <ZoomCanvas key={uri} uri={uri} /> : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="إغلاق الصورة"
          onPress={onClose}
          style={[styles.close, { top: insets.top + space.sm }]}>
          <AppText style={styles.closeText}>✕</AppText>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.94)",
  },
  canvas: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  image: { width: "100%", height: "100%" },
  hint: {
    position: "absolute",
    left: space.lg,
    right: 76,
    alignItems: "center",
  },
  hintText: { color: "rgba(255, 255, 255, 0.72)", textAlign: "center" },
  controls: {
    position: "absolute",
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
    borderRadius: radius.pill,
    backgroundColor: "rgba(31, 26, 23, 0.78)",
  },
  controlButton: {
    minWidth: 44,
    height: 44,
    paddingHorizontal: space.sm,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.14)",
  },
  controlDisabled: { opacity: 0.4 },
  controlText: { color: colors.onPrimary, fontSize: 24, lineHeight: 28 },
  zoomLabel: { minWidth: 52, textAlign: "center", color: colors.onPrimary },
  resetButton: { borderRadius: radius.pill },
  resetText: { color: colors.onPrimary, fontSize: 13, paddingHorizontal: space.xs },
  close: {
    position: "absolute",
    right: space.lg,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255, 255, 255, 0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  closeText: { color: colors.onPrimary, fontSize: 22, lineHeight: 26 },
});
