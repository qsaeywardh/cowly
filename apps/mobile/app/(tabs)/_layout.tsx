import React from "react";
import { Tabs } from "expo-router";
import { Text } from "react-native";
import { useTheme } from "../../src/theme";
const icon = (glyph: string) => ({ color }: { color: string }) =>
  <Text style={{ color, fontSize: 20 }}>{glyph}</Text>;
export default function TabsLayout() {
  const { theme } = useTheme();
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: theme.primary,
      tabBarInactiveTintColor: theme.muted,
      tabBarStyle: { backgroundColor: theme.surface, borderTopColor: theme.border },
    }}>
      <Tabs.Screen name="index" options={{ title: "الرئيسية", tabBarIcon: icon("⌂") }} />
      <Tabs.Screen name="cows" options={{ title: "أبقاري", tabBarIcon: icon("◉") }} />
      <Tabs.Screen name="production" options={{ title: "الإنتاج", tabBarIcon: icon("◍") }} />
      <Tabs.Screen name="market" options={{ title: "السوق", tabBarIcon: icon("▦") }} />
      <Tabs.Screen name="account" options={{ title: "حسابي", tabBarIcon: icon("◎") }} />
      <Tabs.Screen name="more" options={{ href: null }} />
    </Tabs>
  );
}
