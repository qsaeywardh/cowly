import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { GlassCard, Logo, PrimaryButton } from "../src/components/ui";
import { useTheme, fonts } from "../src/theme";
import { ONBOARDING_KEY } from "./index";
const SLIDES = [
  "إدارة جميع أبقارك في مكان واحد.",
  "راقب الإنتاج والصحة والتغذية بسهولة.",
  "اتخذ قرارات أفضل باستخدام البيانات والتحليلات الذكية.",
];
export default function Onboarding() {
  const { theme } = useTheme();
  const [i, setI] = useState(0);
  const finish = async () => {
    await AsyncStorage.setItem(ONBOARDING_KEY, "1");
    router.replace("/(tabs)");
  };
  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <Logo size={96} />
      <GlassCard style={{ alignSelf: "stretch" }}>
        <Text style={[styles.slide, { color: theme.text }]}>{SLIDES[i]}</Text>
        <Text style={{ color: theme.muted, textAlign: "center" }}>{i + 1} / {SLIDES.length}</Text>
      </GlassCard>
      <PrimaryButton label={i < SLIDES.length - 1 ? "التالي" : "ابدأ الآن"}
        onPress={() => (i < SLIDES.length - 1 ? setI(i + 1) : finish())} />
      {i < SLIDES.length - 1
        ? <PrimaryButton label="تخطي" onPress={finish} /> : null}
    </View>
  );
}
const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 18 },
  slide: { fontFamily: fonts.arabicBold, fontSize: 24, textAlign: "center", lineHeight: 36 },
});
