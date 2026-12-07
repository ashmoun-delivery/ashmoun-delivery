import { router, Stack } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, space } from "@/theme";

interface ScreenHeaderProps {
  title: string;
  showBack?: boolean;
  backHref?: string;
  rightElement?: React.ReactNode;
}

export function ScreenHeader({
  title,
  showBack = true,
  backHref,
  rightElement,
}: ScreenHeaderProps) {
  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else if (backHref) {
      router.replace(backHref as any);
    } else {
      router.replace("/");
    }
  };

  return (
    <View style={styles.header}>
      <View style={styles.titleWrapper}>
        {showBack && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="العودة"
            style={styles.backButton}
            onPress={handleBack}>
            <Ionicons name="chevron-forward" size={24} color={colors.ink} />
          </Pressable>
        )}
        <View style={styles.titleContainer}>
          {title && <Text style={styles.title}>{title}</Text>}
        </View>
        {rightElement ? (
          <View style={styles.rightWrapper}>{rightElement}</View>
        ) : (
          <View style={styles.spacer} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  titleWrapper: {
    flex: 1,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: space.xs,
  },
  spacer: { width: 40 },
  titleContainer: { alignItems: "flex-start" },
  rightWrapper: { width: 40, alignItems: "flex-end" },
  title: {
    color: colors.ink,
    fontFamily: "BalooBhaijaan2_700Bold",
    fontSize: 18,
    textAlign: "right",
  },
});

export function useScreenHeader() {
  Stack.Screen({
    options: {
      headerShown: false,
    },
  });
}