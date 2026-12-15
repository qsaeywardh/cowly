import React, { useCallback, useEffect, useState } from "react";
import { Image, Text } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { ConfigBanner, EmptyState, ErrorState, GlassCard, LoadingState,
  PrimaryButton, Screen } from "../../src/components/ui";
import { BodyText, SectionTitle, SuccessCard } from "../../src/components/forms";
import { useTheme, fonts } from "../../src/theme";
import { cowPhotoRepository, cowRepository } from "../../src/lib/repositories";
import { isSupabaseConfigured } from "../../src/lib/supabase";

const STATUS_AR: Record<string, string> = {
  active: "نشطة", pregnant: "حامل", dry: "جافة", sick: "مريضة",
  sold: "مباعة", archived: "مؤرشفة", deceased: "نافقة",
};
export default function CowDetail() {
  const { theme } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [cow, setCow] = useState<any>(null);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [error, setError] = useState(""); const [ok, setOk] = useState("");
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const load = useCallback(async () => {
    if (!isSupabaseConfigured || !id) { setLoading(false); return; }
    setLoading(true);
    try {
      const row = await cowRepository.get(id);
      setCow(row);
      setPhotoUri(row.photo_url ? await cowPhotoRepository.signedUrl(row.photo_url) : null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر تحميل البقرة");
    } finally { setLoading(false); }
  }, [id]);
  useEffect(() => { load(); }, [load]);
  const pickPhoto = async () => {
    setError(""); setOk("");
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) { setError("يلزم إذن الوصول إلى الصور لرفع صورة البقرة."); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"], quality: 0.8,
    });
    if (result.canceled || !result.assets?.[0] || !cow) return;
    try {
      await cowPhotoRepository.upload(cow.id, cow.farm_id, result.assets[0].uri);
      setOk("تم رفع صورة البقرة إلى التخزين الخاص.");
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر رفع الصورة");
    }
  };
  return (
    <Screen title={cow ? (cow.name || `بقرة ${cow.tag_number}`) : "ملف البقرة"}>
      <ConfigBanner />
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} /> : null}
      <SuccessCard message={ok} />
      {cow ? (<>
        {photoUri
          ? <Image source={{ uri: photoUri }}
              style={{ width: "100%", height: 260, borderRadius: 20 }} resizeMode="cover" />
          : <EmptyState title="لا صورة بعد" body="ارفع صورة لهذه البقرة؛ تُحفظ في تخزين خاص وتُعرض برابط مؤقت آمن." />}
        <PrimaryButton label={photoUri ? "تغيير الصورة" : "رفع صورة البقرة"} onPress={pickPhoto} />
        <GlassCard>
          <Text style={{ color: theme.text, fontFamily: fonts.arabic, lineHeight: 26 }}>
            الرقم: {cow.tag_number}{"\n"}السلالة: {cow.breed ?? "—"}{"\n"}
            الحالة: {STATUS_AR[cow.status] ?? cow.status}{"\n"}
            الجنس: {cow.sex === "male" ? "ذكر" : "أنثى"}{"\n"}
            تاريخ الميلاد: {cow.birth_date ?? "—"}{"\n"}
            الوزن: {cow.weight_kg ?? "—"} كغ{"\n"}RFID: {cow.rfid ?? "—"}
            {cow.notes ? `\nملاحظات: ${cow.notes}` : ""}
          </Text>
        </GlassCard>
        <SectionTitle>سجلات هذه البقرة</SectionTitle>
        <BodyText>تُدار سجلات الصحة والتلقيح والإنتاج من أقسامها في «المزيد» وتبويب «الإنتاج»، وترتبط بهذه البقرة مباشرة.</BodyText>
        <PrimaryButton label="الرعاية البيطرية" onPress={() => router.push("/services/health")} />
        <PrimaryButton label="التلقيح والولادة" onPress={() => router.push("/services/breeding")} />
        {cow.status !== "archived" ? (
          <PrimaryButton label="أرشفة البقرة" onPress={async () => {
            try {
              await cowRepository.archive(cow.id);
              setOk("تمت أرشفة البقرة."); load();
            } catch (e) { setError(e instanceof Error ? e.message : "تعذّرت الأرشفة"); }
          }} />) : null}
      </>) : null}
    </Screen>
  );
}
