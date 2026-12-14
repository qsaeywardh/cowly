import React, { useEffect, useState } from "react";
import { Text } from "react-native";
import { router } from "expo-router";
import { ConfigBanner, GlassCard, PrimaryButton, Screen } from "../../src/components/ui";
import { useTheme, fonts } from "../../src/theme";
import { authRepository } from "../../src/lib/repositories";
import { isSupabaseConfigured } from "../../src/lib/supabase";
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
          {profile ? `نوع الحساب: ${profile.role}` : "سجّل الدخول لعرض حسابك وصلاحياتك."}</Text>
      </GlassCard>
      {!profile ? <PrimaryButton label="تسجيل الدخول" onPress={() => router.push("/(auth)/login")} /> : null}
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
