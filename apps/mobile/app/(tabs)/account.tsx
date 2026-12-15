import React, { useEffect, useState } from "react";
import { Text } from "react-native";
import { router } from "expo-router";
import { ConfigBanner, GlassCard, PrimaryButton, Screen } from "../../src/components/ui";
import { useTheme, fonts } from "../../src/theme";
import { authRepository } from "../../src/lib/repositories";
import { isSupabaseConfigured } from "../../src/lib/supabase";
import { ROLE_AR } from "../../src/lib/useProfile";
export default function Account() {
  const { theme, toggle } = useTheme();
  const [profile, setProfile] = useState<any>(null);
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    authRepository.currentProfile().then(setProfile).catch(() => setProfile(null));
  }, []);
  return (
    <Screen title="حسابي">
      <ConfigBanner />
      <GlassCard>
        <Text style={{ color: theme.text, fontFamily: fonts.arabicBold, fontSize: 18 }}>
          {profile?.full_name ?? "ضيف"}</Text>
        <Text style={{ color: theme.muted, fontFamily: fonts.arabic }}>
          {profile ? `نوع الحساب: ${ROLE_AR[profile.role] ?? profile.role}` : "سجّل الدخول لعرض حسابك وصلاحياتك."}</Text>
      </GlassCard>
      {!profile ? <PrimaryButton label="تسجيل الدخول" onPress={() => router.push("/(auth)/login")} /> : null}
      {profile?.role === "veterinarian" ? (
        <PrimaryButton label="بوابة الطبيب البيطري"
          onPress={() => router.push("/services/vet-portal" as never)} />) : null}
      {profile?.role === "dairy_company" ? (
        <PrimaryButton label="بوابة شركة الألبان"
          onPress={() => router.push("/services/dairy-portal" as never)} />) : null}
      {profile?.role === "platform_admin" ? (
        <PrimaryButton label="إدارة المنصة من لوحة الويب (/admin)"
          onPress={() => router.push("/(tabs)/more")} />) : null}
      <PrimaryButton label="الاشتراكات والدفع عبر شام كاش" onPress={() => router.push("/subscriptions")} />
      <PrimaryButton label="صفحة المؤسس" onPress={() => router.push("/founder")} />
      <PrimaryButton label="جميع الخدمات" onPress={() => router.push("/(tabs)/more")} />
      <PrimaryButton label={theme.dark ? "الوضع النهاري" : "الوضع الليلي"} onPress={toggle} />
      {profile ? <PrimaryButton label="تسجيل الخروج" onPress={async () => {
        await authRepository.signOut(); setProfile(null);
      }} /> : null}
    </Screen>
  );
}
