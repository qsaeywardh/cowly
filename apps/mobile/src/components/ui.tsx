import React from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { palette, useTheme, fonts } from "../theme";
import { isSupabaseConfigured } from "../lib/supabase";

export function Logo({ size = 72 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx="50" cy="50" r="46" fill={palette.deepForest} />
      <Path d="M28 62c-4-14 4-30 22-30s26 16 22 30c-3 10-12 14-22 14S31 72 28 62z" fill={palette.ivory} />
      <Circle cx="40" cy="52" r="4" fill={palette.deepForest} />
      <Circle cx="60" cy="52" r="4" fill={palette.deepForest} />
      <Path d="M38 68c7 5 17 5 24 0" stroke={palette.emerald} strokeWidth="4" fill="none" strokeLinecap="round" />
      <Path d="M26 34c-6-2-9-8-8-14 6 0 11 4 13 10" fill={palette.gold} />
      <Path d="M74 34c6-2 9-8 8-14-6 0-11 4-13 10" fill={palette.gold} />
    </Svg>
  );
}
export function Screen({ title, subtitle, children }: {
  title: string; subtitle?: string; children: React.ReactNode;
}) {
  const { theme } = useTheme();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={styles.content}>
      <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
      {subtitle ? <Text style={[styles.sub, { color: theme.muted }]}>{subtitle}</Text> : null}
      {children}
    </ScrollView>
  );
}
export function GlassCard({ children, style }: { children: React.ReactNode; style?: object }) {
  const { theme } = useTheme();
  return (
    <View style={[styles.card, {
      backgroundColor: theme.glass, borderColor: theme.border,
      borderRadius: theme.radius,
    }, style]}>{children}</View>
  );
}
export function PrimaryButton({ label, onPress, disabled }: {
  label: string; onPress: () => void; disabled?: boolean;
}) {
  const { theme } = useTheme();
  return (
    <Pressable onPress={onPress} disabled={disabled}
      style={[styles.btn, { backgroundColor: theme.primary, opacity: disabled ? 0.5 : 1 }]}>
      <Text style={styles.btnText}>{label}</Text>
    </Pressable>
  );
}
export function EmptyState({ title, body }: { title: string; body: string }) {
  const { theme } = useTheme();
  return (
    <GlassCard>
      <Text style={[styles.cardTitle, { color: theme.text }]}>{title}</Text>
      <Text style={{ color: theme.muted, fontFamily: fonts.arabic, lineHeight: 22 }}>{body}</Text>
    </GlassCard>
  );
}
export function LoadingState() {
  const { theme } = useTheme();
  return <ActivityIndicator color={theme.primary} style={{ marginVertical: 24 }} />;
}
export function ErrorState({ message }: { message: string }) {
  const { theme } = useTheme();
  return (
    <GlassCard>
      <Text style={{ color: theme.danger, fontFamily: fonts.arabic }}>{message}</Text>
    </GlassCard>
  );
}
/** Shown until a real Supabase project is configured. No fake data is displayed. */
export function ConfigBanner() {
  if (isSupabaseConfigured) return null;
  return (
    <EmptyState title="الخادم غير مُعدّ بعد"
      body="لم يتم ربط مشروع Supabase بعد، لذلك لا تظهر بيانات حقيقية هنا. أضف EXPO_PUBLIC_SUPABASE_URL وEXPO_PUBLIC_SUPABASE_ANON_KEY في ملف .env ثم أعد التشغيل (انظر docs/SETUP.md)." />
  );
}
export function StatCard({ label, value }: { label: string; value: string }) {
  const { theme } = useTheme();
  return (
    <GlassCard style={{ flexBasis: "47%", flexGrow: 1 }}>
      <Text style={{ color: theme.muted, fontFamily: fonts.arabic, fontSize: 13 }}>{label}</Text>
      <Text style={{ color: theme.text, fontFamily: fonts.arabicBold, fontSize: 24, marginTop: 4 }}>{value}</Text>
    </GlassCard>
  );
}
const styles = StyleSheet.create({
  content: { padding: 20, paddingTop: 56, gap: 14 },
  title: { fontFamily: fonts.arabicBold, fontSize: 28 },
  sub: { fontFamily: fonts.arabic, fontSize: 15, lineHeight: 23 },
  card: { borderWidth: 1, padding: 18, gap: 8,
    shadowColor: "#123D2D", shadowOpacity: 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
  cardTitle: { fontFamily: fonts.arabicBold, fontSize: 17 },
  btn: { borderRadius: 16, paddingVertical: 14, alignItems: "center" },
  btnText: { color: "#FFFFFF", fontFamily: fonts.arabicBold, fontSize: 16 },
});
