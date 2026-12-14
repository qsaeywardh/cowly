import React, { useState } from "react";
import { Text, TextInput } from "react-native";
import { router } from "expo-router";
import { ConfigBanner, ErrorState, GlassCard, PrimaryButton, Screen } from "../../src/components/ui";
import { useTheme, fonts } from "../../src/theme";
import { useFarmData } from "../../src/lib/useFarmData";
import { enqueueMutation } from "../../src/lib/offlineQueue";
import { isSupabaseConfigured } from "../../src/lib/supabase";
export default function NewCow() {
  const { theme } = useTheme();
  const { farmId } = useFarmData(async () => null);
  const [tag, setTag] = useState(""); const [name, setName] = useState("");
  const [breed, setBreed] = useState(""); const [msg, setMsg] = useState("");
  const input = { borderWidth: 1, borderColor: theme.border, borderRadius: 14,
    padding: 14, color: theme.text, fontFamily: fonts.arabic };
  return (
    <Screen title="إضافة بقرة" subtitle="تُحفظ محلياً وتُزامَن عند توفر الاتصال">
      <ConfigBanner />
      <GlassCard>
        <TextInput style={input} placeholder="رقم التعريف *" value={tag} onChangeText={setTag} />
        <TextInput style={input} placeholder="الاسم (اختياري)" value={name} onChangeText={setName} />
        <TextInput style={input} placeholder="السلالة" value={breed} onChangeText={setBreed} />
      </GlassCard>
      {msg ? <ErrorState message={msg} /> : null}
      <PrimaryButton label="حفظ" onPress={async () => {
        if (!tag.trim()) { setMsg("رقم التعريف مطلوب."); return; }
        if (!isSupabaseConfigured || !farmId) {
          setMsg("اربط Supabase وأنشئ مزرعة أولاً حتى تُحفظ البقرة في حسابك."); return;
        }
        await enqueueMutation("cow.create", {
          farm_id: farmId, tag_number: tag.trim(),
          name: name.trim() || null, breed: breed.trim() || null, sex: "female",
        });
        router.back();
      }} />
      <Text style={{ color: theme.muted, fontFamily: fonts.arabic }}>
        الحقول الإضافية (الوزن، RFID، الأب والأم، الصورة) متاحة في صفحة البقرة بعد إنشائها.
      </Text>
    </Screen>
  );
}
