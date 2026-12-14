import React, { useEffect } from "react";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useFonts } from "expo-font";
import { IBMPlexSansArabic_400Regular, IBMPlexSansArabic_700Bold }
  from "@expo-google-fonts/ibm-plex-sans-arabic";
import { Inter_400Regular } from "@expo-google-fonts/inter";
import { ThemeProvider } from "../src/theme";
SplashScreen.preventAutoHideAsync().catch(() => {});
export default function RootLayout() {
  const [loaded] = useFonts({
    IBMPlexSansArabic_400Regular, IBMPlexSansArabic_700Bold, Inter_400Regular,
  });
  useEffect(() => { if (loaded) SplashScreen.hideAsync().catch(() => {}); }, [loaded]);
  if (!loaded) return null;
  return (
    <ThemeProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </ThemeProvider>
  );
}
