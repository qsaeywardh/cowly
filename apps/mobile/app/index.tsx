import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Logo } from "../src/components/ui";
import { palette, fonts } from "../src/theme";
export const ONBOARDING_KEY = "cowly.onboarding.done";
/** Branded splash, then onboarding (first run) or the app. */
export default function Splash() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    (async () => {
      const done = await AsyncStorage.getItem(ONBOARDING_KEY);
      await new Promise((r) => setTimeout(r, 900));
      setReady(true);
      router.replace(done ? "/(tabs)" : "/onboarding");
    })();
  }, []);
  return (
    <View style={styles.root}>
      <Logo size={120} />
      <Text style={styles.name}>COWLY</Text>
      <Text style={styles.tag}>The Operating System for Cattle Farming</Text>
      {!ready ? <Text style={styles.tag}>…</Text> : null}
    </View>
  );
}
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.deepForest,
    alignItems: "center", justifyContent: "center", gap: 14, padding: 24 },
  name: { color: palette.ivory, fontSize: 40, fontFamily: fonts.latin, letterSpacing: 6 },
  tag: { color: palette.softSage, fontSize: 15, fontFamily: fonts.latin, textAlign: "center" },
});
