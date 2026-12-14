import React, { useState } from "react";
import { Text, TextInput } from "react-native";
import { router } from "expo-router";
import { ConfigBanner, ErrorState, GlassCard, PrimaryButton, Screen } from "../../src/components/ui";
import { useTheme, fonts } from "../../src/theme";
import { authRepository } from "../../src/lib/repositories";
import { isSupabaseConfigured } from "../../src/lib/supabase";

export default function Login() {
  const { theme } = useTheme();
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const input = { borderWidth: 1, borderColor: theme.border, borderRadius: 14,
    padding: 14, color: theme.text, fontFamily: fonts.arabic };
  return (
    <Screen title="تسجيل الدخول" subtitle="أهلاً بعودتك إلى COWLY">
      <ConfigBanner />
      <GlassCard>
        <TextInput style={input} placeholder="البريد الإلكتروني" autoCapitalize="none"
          keyboardType="email-address" value={email} onChangeText={setEmail} />
        <TextInput style={input} placeholder="كلمة المرور" secureTextEntry
          value={password} onChangeText={setPassword} />
      </GlassCard>
      {error ? <ErrorState message={error} /> : null}
      <PrimaryButton label="دخول" disabled={busy || !isSupabaseConfigured} onPress={async () => {
        setBusy(true); setError("");
        try { await authRepository.signIn(email.trim(), password); router.replace("/(tabs)"); }
        catch (e) { setError(e instanceof Error ? e.message : "تعذّر تسجيل الدخول"); }
        finally { setBusy(false); }
      }} />
      <PrimaryButton label="إنشاء حساب جديد" onPress={() => router.push("/(auth)/register")} />
      <PrimaryButton label="استعادة كلمة المرور" onPress={() => router.push("/(auth)/forgot")} />
    </Screen>
  );
}
