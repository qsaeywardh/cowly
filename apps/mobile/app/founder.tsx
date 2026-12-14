import React, { useEffect, useState } from "react";
import { Image, Text } from "react-native";
import { ConfigBanner, EmptyState, GlassCard, Screen } from "../src/components/ui";
import { useTheme, fonts } from "../src/theme";
import { founderRepository } from "../src/lib/repositories";
import { isSupabaseConfigured } from "../src/lib/supabase";
/**
 * Founder page. Content comes only from the admin-managed founder_profile
 * record — no biography, achievements or links are invented in code.
 */
export default function Founder() {
  const { theme } = useTheme();
  const [founder, setFounder] = useState<any>(null);
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    founderRepository.get().then(setFounder).catch(() => setFounder(null));
  }, []);
  return (
    <Screen title="أحمد الحرك" subtitle="Founder of COWLY">
      <ConfigBanner />
      {founder?.photo_url ? (
        <Image source={{ uri: founder.photo_url }}
          style={{ width: 160, height: 160, borderRadius: 80, alignSelf: "center" }} />
      ) : null}
      {founder?.bio_ar ? (
        <GlassCard>
          <Text style={{ color: theme.text, fontFamily: fonts.arabic, lineHeight: 26 }}>
            {founder.bio_ar}</Text>
          {founder.vision_ar ? (
            <Text style={{ color: theme.muted, fontFamily: fonts.arabic, lineHeight: 24 }}>
              الرؤية: {founder.vision_ar}</Text>) : null}
          {founder.mission_ar ? (
            <Text style={{ color: theme.muted, fontFamily: fonts.arabic, lineHeight: 24 }}>
              الرسالة: {founder.mission_ar}</Text>) : null}
        </GlassCard>
      ) : (
        <EmptyState title="النبذة الرسمية قيد الإعداد"
          body="ستُضاف صورة أحمد الحرك ونبذته ورؤيته وقصة تأسيس COWLY وروابط التواصل من لوحة الإدارة، دون أي معلومات غير مقدمة منه." />
      )}
    </Screen>
  );
}
