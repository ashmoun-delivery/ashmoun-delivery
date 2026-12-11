import Ionicons from "@expo/vector-icons/Ionicons";
import { useConvexAuth, useQuery } from "convex/react";
import { router, Stack, useNavigation } from "expo-router";
import { useCallback, useEffect } from "react";
import { Pressable, StyleSheet } from "react-native";
import { api } from "@/convex/_generated/api";
import { colors, space, stackScreenOptions } from "@/theme";

export default function AuthLayout() {
  const { isAuthenticated } = useConvexAuth();
  const me = useQuery(api.users.me, isAuthenticated ? {} : "skip");
  const done = isAuthenticated && Boolean(me?.name);
  const navigation = useNavigation();

  const leave = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
    else router.replace("/");
  }, [navigation]);

  useEffect(() => {
    if (done) leave();
  }, [done, leave]);

  return (
    <Stack
      screenOptions={({ navigation: stack }) => ({
        ...stackScreenOptions,
        headerLeft: () => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="رجوع"
            onPress={() => (stack.getState().index > 0 ? stack.goBack() : leave())}
            hitSlop={12}
            style={styles.back}>
            <Ionicons name="arrow-forward" size={24} color={colors.ink} />
          </Pressable>
        ),
      })}>
      <Stack.Screen name="sign-in" options={{ title: "" }} />
    </Stack>
  );
}

const styles = StyleSheet.create({
  back: { padding: space.sm },
});
