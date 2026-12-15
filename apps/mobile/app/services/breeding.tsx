import React, { useState } from "react";
import { Text } from "react-native";
import { ConfigBanner, EmptyState, ErrorState, GlassCard, LoadingState,
  PrimaryButton, Screen } from "../../src/components/ui";
import { BodyText, Choice, CowPicker, Field, SectionTitle, SuccessCard,
  cowLabel, todayIso } from "../../src/components/forms";
import { useTheme, fonts } from "../../src/theme";
import { useFarmData } from "../../src/lib/useFarmData";
import { breedingRepository, cowRepository } from "../../src/lib/repositories";
import { expectedCalvingDate, isValidDateString } from "@cowly/shared";

type Kind = "insemination" | "pregnancy_check" | "calving" | "dry_off";
const KIND_LABEL: Record<Kind, string> = {
  insemination: "تلقيح", pregnancy_check: "فحص حمل", calving: "ولادة", dry_off: "تجفيف",
};
export default function Breeding() {
  const { theme } = useTheme();
  const { loading, error, farmId, data, reload } = useFarmData(async (id) => ({
    cows: await cowRepository.list(id),
    events: await breedingRepository.list(id),
  }));
  const cows = data?.cows ?? [];
  const [cowId, setCowId] = useState(""); const [kind, setKind] = useState<Kind>("insemination");
  const [date, setDate] = useState(todayIso()); const [sire, setSire] = useState("");
  const [result, setResult] = useState(""); const [notes, setNotes] = useState("");
  const [calfTag, setCalfTag] = useState(""); const [calfSex, setCalfSex] =
    useState<"female" | "male">("female");
  const [msg, setMsg] = useState(""); const [ok, setOk] = useState("");
  const selectedCow = cowId || cows[0]?.id || "";
  const upcoming = (data?.events ?? [])
    .filter((e: any) => e.expected_calving_on && e.expected_calving_on >= todayIso())
    .sort((a: any, b: any) => a.expected_calving_on.localeCompare(b.expected_calving_on));
  return (
    <Screen title="التلقيح والولادة" subtitle="متابعة التلقيح والحمل والولادات المتوقعة (تقدير 283 يوماً)">
      <ConfigBanner />
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} /> : null}
      {!loading && !farmId ? <EmptyState title="لا توجد مزرعة بعد"
        body="أنشئ مزرعتك أولاً لتسجيل أحداث التلقيح والولادة." /> : null}
      {msg ? <ErrorState message={msg} /> : null}
      <SuccessCard message={ok} />

      <SectionTitle>الولادات المتوقعة القادمة</SectionTitle>
      {upcoming.length === 0
        ? <EmptyState title="لا ولادات متوقعة مسجلة" body="سجّل تلقيحاً لحساب موعد الولادة المتوقع." />
        : upcoming.map((e: any) => (
          <GlassCard key={e.id}>
            <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>
              {cowLabel(cows, e.cow_id)}</Text>
            <BodyText>{`الولادة المتوقعة: ${e.expected_calving_on} (تلقيح ${e.event_date})`}</BodyText>
          </GlassCard>))}

      <SectionTitle>حدث جديد</SectionTitle>
      <GlassCard>
        <CowPicker cows={cows} value={selectedCow} onChange={setCowId} />
        <Choice label="نوع الحدث" value={kind} onChange={setKind} options={[
          ["insemination", "تلقيح"], ["pregnancy_check", "فحص حمل"],
          ["calving", "ولادة"], ["dry_off", "تجفيف"]]} />
        <Field label="التاريخ (YYYY-MM-DD)" value={date} onChangeText={setDate} />
        {kind === "insemination"
          ? <Field label="اسم الثور / السائل المنوي" value={sire} onChangeText={setSire} /> : null}
        {kind === "pregnancy_check"
          ? <Choice label="النتيجة" value={result || "pregnant"} onChange={setResult} options={[
              ["pregnant", "حامل"], ["not_pregnant", "غير حامل"]]} /> : null}
        {kind === "calving" ? (<>
          <Field label="رقم تعريف العجل الجديد *" value={calfTag} onChangeText={setCalfTag} />
          <Choice label="جنس العجل" value={calfSex} onChange={setCalfSex} options={[
            ["female", "أنثى"], ["male", "ذكر"]]} />
        </>) : null}
        <Field label="ملاحظات" value={notes} onChangeText={setNotes} multiline />
        {kind === "insemination" && isValidDateString(date)
          ? <BodyText>{`موعد الولادة المتوقع: ${expectedCalvingDate(date)}`}</BodyText> : null}
      </GlassCard>
      <PrimaryButton label="حفظ الحدث" onPress={async () => {
        setMsg(""); setOk("");
        if (!farmId || !selectedCow) { setMsg("أنشئ مزرعة وأضف بقرة أولاً."); return; }
        if (!isValidDateString(date)) { setMsg("أدخل التاريخ بصيغة YYYY-MM-DD."); return; }
        try {
          let calfId: string | null = null;
          if (kind === "calving") {
            if (!calfTag.trim()) { setMsg("رقم تعريف العجل مطلوب لتسجيل الولادة."); return; }
            const calf = await cowRepository.create({
              farm_id: farmId, tag_number: calfTag.trim(), sex: calfSex,
              birth_date: date, dam_id: selectedCow, status: "active",
            });
            calfId = calf.id;
          }
          await breedingRepository.add({
            farm_id: farmId, cow_id: selectedCow, kind, event_date: date,
            sire_name: sire.trim() || null,
            expected_calving_on: kind === "insemination" ? expectedCalvingDate(date) : null,
            result: kind === "pregnancy_check" ? (result || "pregnant") : null,
            calf_id: calfId, notes: notes.trim() || null,
          });
          if (kind === "pregnancy_check" && (result || "pregnant") === "pregnant")
            await breedingRepository.setCowStatus(selectedCow, "pregnant");
          if (kind === "dry_off") await breedingRepository.setCowStatus(selectedCow, "dry");
          if (kind === "calving") await breedingRepository.setCowStatus(selectedCow, "active");
          setOk(kind === "calving" ? "تم تسجيل الولادة وإضافة العجل إلى القطيع." : "تم حفظ الحدث.");
          setCalfTag(""); setNotes(""); reload();
        } catch (e) { setMsg(e instanceof Error ? e.message : "تعذّر الحفظ"); }
      }} />

      <SectionTitle>سجل الأحداث</SectionTitle>
      {(data?.events ?? []).length === 0
        ? <EmptyState title="لا توجد أحداث بعد" body="سجّل أول تلقيح أو فحص حمل أو ولادة." /> : null}
      {(data?.events ?? []).map((e: any) => (
        <GlassCard key={e.id}>
          <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>
            {KIND_LABEL[e.kind as Kind] ?? e.kind} — {cowLabel(cows, e.cow_id)}</Text>
          <BodyText>{`${e.event_date}${e.sire_name ? ` · الثور: ${e.sire_name}` : ""}${
            e.expected_calving_on ? ` · ولادة متوقعة: ${e.expected_calving_on}` : ""}${
            e.result ? ` · النتيجة: ${e.result === "pregnant" ? "حامل" : "غير حامل"}` : ""}`}</BodyText>
        </GlassCard>
      ))}
    </Screen>
  );
}
