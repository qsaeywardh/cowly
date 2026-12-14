import React, { useState } from "react";
import { Text, TextInput } from "react-native";
import { router } from "expo-router";
import { ConfigBanner, ErrorState, GlassCard, PrimaryButton, Screen } from "../../src/components/ui";
import { useTheme, fonts } from "../../src/theme";
import { authRepository } from "../../src/lib/repositories";
import { isSupabaseConfigured } from "../../src/lib/supabase";

export default function Forgot() {
  const { theme } = useTheme();
  const [email, setEmail] = useState(""); const [msg, setMsg] = useState("");
  return (
    <Screen title="استعادة كلمة المرور" subtitle="سنرسل رابط الاستعادة إلى بريدك">
      <ConfigBanner />
      <GlassCard>
        <TextInput placeholder="البريد الإلكتروني" autoCapitalize="none"
          keyboardType="email-address" value={email} onChangeText={setEmail}
          style={{ borderWidth: 1, borderColor: theme.border, borderRadius: 14,
            padding: 14, color: theme.text, fontFamily: fonts.arabic }} />
      </GlassCard>
      {msg ? <GlassCard><Text style={{ color: theme.text, fontFamily: fonts.arabic }}>{msg}</Text></GlassCard> : null}
      <PrimaryButton label="إرسال رابط الاستعادة" disabled={!isSupabaseConfigured} onPress={async () => {
        try { await authRepository.resetPassword(email.trim());
          setMsg("إذا كان البريد مسجلاً، سيصلك رابط الاستعادة."); }
        catch (e) { setMsg(e instanceof Error ? e.message : "حدث خطأ"); }
      }} />
    </Screen>
  );
}
