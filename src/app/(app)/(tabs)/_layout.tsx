import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs } from "expo-router";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import type { ComponentProps } from "react";
import { colors, fonts } from "@/theme";

function icon(activeName: ComponentProps<typeof Ionicons>["name"], inactiveName: ComponentProps<typeof Ionicons>["name"]) {
  return function TabIcon({ focused, size }: { focused: boolean; size: number }) {
    return (
      <Ionicons
        name={focused ? activeName : inactiveName}
        color={focused ? colors.primary : colors.muted}
        size={size - 2}
      />
    );
  };
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const bottomInset = insets.bottom > 0 ? insets.bottom : 20;

  return (
    <SafeAreaProvider>
      <Tabs
        screenOptions={{
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.background },
          headerTitleStyle: { fontFamily: fonts.bold, color: colors.ink },
          sceneStyle: { backgroundColor: colors.background },
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.muted,
          tabBarStyle: {
            backgroundColor: colors.background,
            borderTopWidth: 0,
            borderRadius: 0,
            marginHorizontal: 0,
            marginBottom: 0,
            height: 70 + bottomInset,
            paddingTop: 0,
            paddingBottom: bottomInset + 16,
            shadowColor: "#141414",
            shadowOpacity: 0.12,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 6 },
            elevation: 10,
          },
          tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14 },
        }}>
        <Tabs.Screen name="index" options={{ title: "الرئيسية", headerShown: false, tabBarIcon: icon("home", "home-outline") }} />
        <Tabs.Screen name="orders" options={{ title: "طلباتي", headerShown: false, tabBarIcon: icon("receipt", "receipt-outline") }} />
        <Tabs.Screen name="cart" options={{ title: "طلب خاص", headerShown: false, tabBarIcon: icon("sparkles", "sparkles-outline") }} />
        <Tabs.Screen name="profile" options={{ title: "حسابي", headerShown: false, tabBarIcon: icon("person", "person-outline") }} />
      </Tabs>
    </SafeAreaProvider>
  );
}