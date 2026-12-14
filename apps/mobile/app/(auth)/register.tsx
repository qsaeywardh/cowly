import React, { useState } from "react";
import { Text, TextInput } from "react-native";
import { router } from "expo-router";
import { ConfigBanner, ErrorState, GlassCard, PrimaryButton, Screen } from "../../src/components/ui";
import { useTheme, fonts } from "../../src/theme";
import { authRepository } from "../../src/lib/repositories";
import { isSupabaseConfigured } from "../../src/lib/supabase";

const ROLES: [string, string][] = [
  ["farmer", "مربي أبقار"], ["farm_owner", "صاحب مزرعة"],
  ["veterinarian", "طبيب بيطري"], ["dairy_company", "شركة ألبان"],
  ["supplier", "مورد منتجات وأعلاف"], ["agri_manager", "مدير مؤسسة زراعية"],
];
export default function Register() {
  const { theme } = useTheme();
  const [name, setName] = useState(""); const [email, setEmail] = useState("");
  const [password, setPassword] = useState(""); const [role, setRole] = useState("farmer");
  const [error, setError] = useState(""); const [done, setDone] = useState(false);
  const input = { borderWidth: 1, borderColor: theme.border, borderRadius: 14,
    padding: 14, color: theme.text, fontFamily: fonts.arabic };
  return (
    <Screen title="إنشاء حساب" subtitle="اختر نوع حسابك؛ لكل نوع صلاحيات مختلفة">
      <ConfigBanner />
      <GlassCard>
        <TextInput style={input} placeholder="الاسم الكامل" value={name} onChangeText={setName} />
        <TextInput style={input} placeholder="البريد الإلكتروني" autoCapitalize="none"
          keyboardType="email-address" value={email} onChangeText={setEmail} />
        <TextInput style={input} placeholder="كلمة المرور" secureTextEntry
          value={password} onChangeText={setPassword} />
        {ROLES.map(([value, label]) => (
          <Text key={value} onPress={() => setRole(value)}
            style={{ color: role === value ? theme.primary : theme.muted,
              fontFamily: fonts.arabicBold, paddingVertical: 6 }}>
            {role === value ? "● " : "○ "}{label}
          </Text>
        ))}
      </GlassCard>
      {error ? <ErrorState message={error} /> : null}
      {done ? <GlassCard><Text style={{ color: theme.text, fontFamily: fonts.arabic }}>
        تم إنشاء الحساب. تحقق من بريدك الإلكتروني لتفعيله ثم سجّل الدخول.</Text></GlassCard> : null}
      <PrimaryButton label="إنشاء الحساب" disabled={!isSupabaseConfigured} onPress={async () => {
        setError("");
        try { await authRepository.signUp(email.trim(), password, name.trim(), role); setDone(true); }
        catch (e) { setError(e instanceof Error ? e.message : "تعذّر إنشاء الحساب"); }
      }} />
    </Screen>
  );
}
