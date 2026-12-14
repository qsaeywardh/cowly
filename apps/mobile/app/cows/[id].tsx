import React, { useEffect, useState } from "react";
import { Text } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { ConfigBanner, EmptyState, ErrorState, GlassCard, LoadingState, Screen } from "../../src/components/ui";
import { useTheme, fonts } from "../../src/theme";
import { cowRepository } from "../../src/lib/repositories";
import { isSupabaseConfigured } from "../../src/lib/supabase";
const SECTIONS = ["سجل الإنتاج", "سجل الصحة", "سجل التلقيح", "الولادات",
  "التغذية", "المصروفات", "الصور والمرفقات", "سجل التعديلات"];
export default function CowDetail() {
  const { theme } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [cow, setCow] = useState<any>(null);
  const [error, setError] = useState(""); const [loading, setLoading] = useState(isSupabaseConfigured);
  useEffect(() => {
    if (!isSupabaseConfigured || !id) { setLoading(false); return; }
    cowRepository.get(id).then(setCow)
      .catch((e) => setError(e instanceof Error ? e.message : "تعذّر تحميل البقرة"))
      .finally(() => setLoading(false));
  }, [id]);
  return (
    <Screen title={cow ? (cow.name || `بقرة ${cow.tag_number}`) : "ملف البقرة"}>
      <ConfigBanner />
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} /> : null}
      {cow ? (
        <GlassCard>
          <Text style={{ color: theme.text, fontFamily: fonts.arabic, lineHeight: 26 }}>
            الرقم: {cow.tag_number}{"\n"}السلالة: {cow.breed ?? "—"}{"\n"}
            الحالة: {cow.status}{"\n"}الوزن: {cow.weight_kg ?? "—"} كغ{"\n"}
            RFID: {cow.rfid ?? "—"}
          </Text>
        </GlassCard>
      ) : null}
      {SECTIONS.map((s) => (
        <EmptyState key={s} title={s} body="لا توجد سجلات بعد لهذه البقرة." />
      ))}
    </Screen>
  );
}
