import React, { useState } from "react";
import { Text } from "react-native";
import { ConfigBanner, EmptyState, ErrorState, GlassCard, LoadingState,
  PrimaryButton, Screen } from "../../src/components/ui";
import { BodyText, Choice, CowPicker, Field, SectionTitle, SuccessCard,
  cowLabel, todayIso } from "../../src/components/forms";
import { useTheme, fonts } from "../../src/theme";
import { useFarmData } from "../../src/lib/useFarmData";
import { cowRepository, healthRepository } from "../../src/lib/repositories";
import { enqueueMutation, syncQueue } from "../../src/lib/offlineQueue";
import { isValidDateString } from "@cowly/shared";

type Tab = "records" | "vaccinations" | "treatments" | "visits";
const KINDS = [["checkup", "فحص"], ["illness", "مرض مسجل"], ["treatment", "علاج"],
  ["vaccination", "لقاح"], ["visit", "زيارة"], ["note", "ملاحظة"]] as const;

export default function Health() {
  const { theme } = useTheme();
  const { loading, error, farmId, data, reload } = useFarmData(async (id) => ({
    cows: await cowRepository.list(id),
    records: await healthRepository.records(id),
    vaccinations: await healthRepository.vaccinations(id),
    treatments: await healthRepository.treatments(id),
    visits: await healthRepository.visits(id),
    vets: await healthRepository.approvedVets(id).catch(() => []),
  }));
  const cows = data?.cows ?? [];
  const [tab, setTab] = useState<Tab>("records");
  const [cowId, setCowId] = useState("");
  const [msg, setMsg] = useState(""); const [ok, setOk] = useState("");
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>("checkup");
  const [title, setTitle] = useState(""); const [desc, setDesc] = useState("");
  const [date, setDate] = useState(todayIso()); const [followUp, setFollowUp] = useState("");
  const [vaccine, setVaccine] = useState(""); const [nextDue, setNextDue] = useState("");
  const [batch, setBatch] = useState("");
  const [medicine, setMedicine] = useState(""); const [dosage, setDosage] = useState("");
  const [startsOn, setStartsOn] = useState(todayIso()); const [endsOn, setEndsOn] = useState("");
  const [vetId, setVetId] = useState(""); const [visitAt, setVisitAt] = useState(todayIso());
  const [reason, setReason] = useState("");
  const selectedCow = cowId || cows[0]?.id || "";
  const guard = () => {
    setMsg(""); setOk("");
    if (!farmId) { setMsg("أنشئ مزرعة واربط الخادم أولاً."); return false; }
    if (!selectedCow) { setMsg("أضف بقرة أولاً من تبويب «أبقاري»."); return false; }
    return true;
  };
  const row = (main: string, sub: string) => (
    <GlassCard key={main + sub}>
      <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>{main}</Text>
      <Text style={{ color: theme.muted, fontFamily: fonts.arabic }}>{sub}</Text>
    </GlassCard>
  );
  return (
    <Screen title="الرعاية البيطرية"
      subtitle="الملفات الصحية واللقاحات والعلاجات المسجلة والزيارات — التطبيق يسجّل ولا يشخّص ولا يصف علاجاً؛ القرار للطبيب البيطري.">
      <ConfigBanner />
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} /> : null}
      {!loading && !farmId ? <EmptyState title="لا توجد مزرعة بعد"
        body="أنشئ مزرعتك أولاً لتسجيل السجلات الصحية لأبقارك." /> : null}
      <Choice label="القسم" value={tab} onChange={setTab} options={[
        ["records", "السجلات"], ["vaccinations", "اللقاحات"],
        ["treatments", "العلاجات"], ["visits", "الزيارات"]]} />
      {msg ? <ErrorState message={msg} /> : null}
      <SuccessCard message={ok} />

      {tab === "records" ? (<>
        <SectionTitle>سجل صحي جديد</SectionTitle>
        <GlassCard>
          <CowPicker cows={cows} value={selectedCow} onChange={setCowId} />
          <Choice label="النوع" value={kind} onChange={setKind} options={KINDS} />
          <Field label="العنوان *" value={title} onChangeText={setTitle} placeholder="مثال: فحص دوري" />
          <Field label="الوصف" value={desc} onChangeText={setDesc} multiline />
          <Field label="التاريخ (YYYY-MM-DD)" value={date} onChangeText={setDate} />
          <Field label="موعد المتابعة (اختياري)" value={followUp} onChangeText={setFollowUp}
            placeholder="YYYY-MM-DD" />
        </GlassCard>
        <PrimaryButton label="حفظ السجل" onPress={async () => {
          if (!guard()) return;
          if (!title.trim()) { setMsg("العنوان مطلوب."); return; }
          if (!isValidDateString(date) || (followUp && !isValidDateString(followUp))) {
            setMsg("أدخل التاريخ بصيغة YYYY-MM-DD."); return;
          }
          try {
            await enqueueMutation("health_event.create", {
              farm_id: farmId, cow_id: selectedCow, kind, title: title.trim(),
              description: desc.trim() || null, recorded_on: date,
              follow_up_on: followUp || null,
            });
            const r = await syncQueue();
            setOk(r.synced ? "تم حفظ السجل الصحي ومزامنته."
              : "حُفظ السجل محلياً وسيُزامَن عند عودة الاتصال.");
            setTitle(""); setDesc(""); reload();
          } catch (e) { setMsg(e instanceof Error ? e.message : "تعذّر الحفظ"); }
        }} />
        <SectionTitle>السجلات</SectionTitle>
        {(data?.records ?? []).length === 0
          ? <EmptyState title="لا توجد سجلات صحية بعد" body="سجّل أول فحص أو ملاحظة صحية." /> : null}
        {(data?.records ?? []).map((r: any) => row(
          `${r.title} — ${cowLabel(cows, r.cow_id)}`,
          `${r.recorded_on}${r.follow_up_on ? ` · متابعة: ${r.follow_up_on}` : ""}${r.description ? `\n${r.description}` : ""}`))}
      </>) : null}

      {tab === "vaccinations" ? (<>
        <SectionTitle>لقاح جديد</SectionTitle>
        <GlassCard>
          <CowPicker cows={cows} value={selectedCow} onChange={setCowId} />
          <Field label="اسم اللقاح *" value={vaccine} onChangeText={setVaccine} />
          <Field label="تاريخ الإعطاء (YYYY-MM-DD)" value={date} onChangeText={setDate} />
          <Field label="الجرعة القادمة (اختياري)" value={nextDue} onChangeText={setNextDue}
            placeholder="YYYY-MM-DD" />
          <Field label="رقم التشغيلة (اختياري)" value={batch} onChangeText={setBatch} />
        </GlassCard>
        <PrimaryButton label="حفظ اللقاح" onPress={async () => {
          if (!guard()) return;
          if (!vaccine.trim() || !isValidDateString(date)
            || (nextDue && !isValidDateString(nextDue))) {
            setMsg("أدخل اسم اللقاح وتواريخ صحيحة بصيغة YYYY-MM-DD."); return;
          }
          try {
            await healthRepository.addVaccination({
              farm_id: farmId, cow_id: selectedCow, vaccine_name: vaccine.trim(),
              administered_on: date, next_due_on: nextDue || null,
              batch_number: batch.trim() || null,
            });
            setOk("تم حفظ اللقاح."); setVaccine(""); reload();
          } catch (e) { setMsg(e instanceof Error ? e.message : "تعذّر الحفظ"); }
        }} />
        <SectionTitle>اللقاحات (الأقرب استحقاقاً أولاً)</SectionTitle>
        {(data?.vaccinations ?? []).length === 0
          ? <EmptyState title="لا توجد لقاحات مسجلة" body="سجّل اللقاحات ومواعيد جرعاتها القادمة." /> : null}
        {(data?.vaccinations ?? []).map((v: any) => row(
          `${v.vaccine_name} — ${cowLabel(cows, v.cow_id)}`,
          `أُعطي: ${v.administered_on}${v.next_due_on ? ` · القادم: ${v.next_due_on}` : ""}`))}
      </>) : null}

      {tab === "treatments" ? (<>
        <SectionTitle>علاج مسجل جديد</SectionTitle>
        <BodyText>سجّل هنا فقط ما وصفه الطبيب البيطري فعلياً؛ التطبيق لا يصف علاجاً.</BodyText>
        <GlassCard>
          <CowPicker cows={cows} value={selectedCow} onChange={setCowId} />
          <Field label="اسم الدواء *" value={medicine} onChangeText={setMedicine} />
          <Field label="الجرعة كما وصفها البيطري" value={dosage} onChangeText={setDosage} />
          <Field label="يبدأ في (YYYY-MM-DD)" value={startsOn} onChangeText={setStartsOn} />
          <Field label="ينتهي في (اختياري)" value={endsOn} onChangeText={setEndsOn}
            placeholder="YYYY-MM-DD" />
        </GlassCard>
        <PrimaryButton label="حفظ العلاج" onPress={async () => {
          if (!guard()) return;
          if (!medicine.trim() || !isValidDateString(startsOn)
            || (endsOn && !isValidDateString(endsOn))) {
            setMsg("أدخل اسم الدواء وتواريخ صحيحة."); return;
          }
          try {
            await healthRepository.addTreatment({
              farm_id: farmId, cow_id: selectedCow, medicine_name: medicine.trim(),
              dosage: dosage.trim() || null, starts_on: startsOn, ends_on: endsOn || null,
            });
            setOk("تم حفظ العلاج المسجل."); setMedicine(""); reload();
          } catch (e) { setMsg(e instanceof Error ? e.message : "تعذّر الحفظ"); }
        }} />
        <SectionTitle>العلاجات المسجلة</SectionTitle>
        {(data?.treatments ?? []).length === 0
          ? <EmptyState title="لا توجد علاجات مسجلة" body="ستظهر هنا العلاجات التي وصفها البيطري وسجّلتها." /> : null}
        {(data?.treatments ?? []).map((t: any) => row(
          `${t.medicine_name} — ${cowLabel(cows, t.cow_id)}`,
          `${t.dosage ?? ""} ${t.starts_on ?? ""}${t.ends_on ? ` ← ${t.ends_on}` : ""}`))}
      </>) : null}

      {tab === "visits" ? (<>
        <SectionTitle>جدولة زيارة بيطرية</SectionTitle>
        {(data?.vets ?? []).length === 0
          ? <EmptyState title="لا يوجد طبيب بيطري مرتبط بمزرعتك"
              body="اربط طبيباً بيطرياً ووافق على طلب التعاون أولاً، ثم يمكنك جدولة زياراته هنا." />
          : (<>
            <GlassCard>
              <Choice label="الطبيب البيطري" value={vetId || data!.vets[0].veterinarian_id}
                onChange={setVetId}
                options={data!.vets.map((v: any): [string, string] =>
                  [v.veterinarian_id, v.profiles?.full_name ?? "طبيب بيطري"])} />
              <Field label="تاريخ الزيارة (YYYY-MM-DD)" value={visitAt} onChangeText={setVisitAt} />
              <Field label="سبب الزيارة" value={reason} onChangeText={setReason} />
            </GlassCard>
            <PrimaryButton label="جدولة الزيارة" onPress={async () => {
              if (!farmId) { setMsg("أنشئ مزرعة أولاً."); return; }
              if (!isValidDateString(visitAt)) { setMsg("أدخل تاريخاً صحيحاً."); return; }
              try {
                await healthRepository.addVisit({
                  farm_id: farmId, veterinarian_id: vetId || data!.vets[0].veterinarian_id,
                  scheduled_at: `${visitAt}T09:00:00`, reason: reason.trim() || null,
                  status: "scheduled",
                });
                setOk("تمت جدولة الزيارة."); setReason(""); reload();
              } catch (e) { setMsg(e instanceof Error ? e.message : "تعذّر الحفظ"); }
            }} />
          </>)}
        <SectionTitle>الزيارات</SectionTitle>
        {(data?.visits ?? []).length === 0
          ? <EmptyState title="لا توجد زيارات" body="ستظهر هنا الزيارات المجدولة والمكتملة." /> : null}
        {(data?.visits ?? []).map((v: any) => (
          <GlassCard key={v.id}>
            <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>
              {String(v.scheduled_at).slice(0, 10)} · {v.status === "completed" ? "مكتملة"
                : v.status === "cancelled" ? "ملغاة" : "مجدولة"}</Text>
            <BodyText>{v.reason ?? ""}{v.report ? `\nالتقرير: ${v.report}` : ""}</BodyText>
            {v.status === "scheduled" ? (
              <PrimaryButton label="إتمام الزيارة" onPress={async () => {
                try { await healthRepository.completeVisit(v.id); setOk("أُتمّت الزيارة."); reload(); }
                catch (e) { setMsg(e instanceof Error ? e.message : "تعذّر التحديث"); }
              }} />) : null}
          </GlassCard>
        ))}
      </>) : null}
    </Screen>
  );
}
