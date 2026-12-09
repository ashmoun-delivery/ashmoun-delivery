import Ionicons from "@expo/vector-icons/Ionicons";
import { useMutation } from "convex/react";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { errorMessage } from "@/lib/errors";
import { haptics } from "@/lib/haptics";
import { showToast } from "@/lib/toast";
import { colors } from "@/theme";

const STARS = [1, 2, 3, 4, 5] as const;
const GOLD = "#F2A20C";

/** Five stars for a delivered order: tappable until rated, then they show the rating. */
export function StarRating({ orderId, rating, size = 32 }: { orderId: Id<"orders">; rating?: number; size?: number }) {
  const rate = useMutation(api.ratings.rate);
  const [sending, setSending] = useState<number | null>(null);
  const shown = rating ?? sending ?? 0;
  const locked = rating !== undefined || sending !== null;

  async function onRate(stars: number) {
    haptics.tap();
    setSending(stars);
    try {
      await rate({ orderId, stars });
      showToast({ message: "شكراً على تقييمك", icon: "⭐" });
    } catch (e) {
      showToast({ message: errorMessage(e), tone: "error" });
    } finally {
      setSending(null);
    }
  }

  return (
    <View style={styles.row}>
      {STARS.map((stars) => (
        <Pressable
          key={stars}
          accessibilityRole="button"
          accessibilityLabel={`${stars} من 5 نجوم`}
          accessibilityState={{ selected: stars <= shown, disabled: locked }}
          disabled={locked}
          hitSlop={4}
          onPress={() => void onRate(stars)}
          style={({ pressed }) => [styles.star, { width: size + 8, height: size + 8 }, pressed && styles.pressed]}>
          <Ionicons name={stars <= shown ? "star" : "star-outline"} size={size} color={stars <= shown ? GOLD : colors.faint} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "center" },
  star: { alignItems: "center", justifyContent: "center" },
  pressed: { transform: [{ scale: 0.9 }] },
});
