import React, { useState } from "react";
import { Text } from "react-native";
import { ConfigBanner, EmptyState, ErrorState, GlassCard, LoadingState,
  PrimaryButton, Screen } from "../../src/components/ui";
import { BodyText, Field, SectionTitle, cowLabel, todayIso }
  from "../../src/components/forms";
import { useTheme, fonts } from "../../src/theme";
import { useFarmData } from "../../src/lib/useFarmData";
import { breedingRepository, cowRepository, feedRepository, financeRepository,
  healthRepository, milkBulkRepository } from "../../src/lib/repositories";
import { addDays, buildCowAiInsights, type CowAiInsights } from "@cowly/shared";

const DISCLAIMER =
  "Cow AI يحلّل بيانات مزرعتك المسجلة فقط. لا يقدم تشخيصاً بيطرياً ولا يصف علاجاً؛ " +
  "لأي سؤال صحي استشر طبيباً بيطرياً.";
const QUESTIONS = [
  "كم إنتاج الحليب هذا الأسبوع؟",
  "أي الأبقار تحتاج متابعة؟",
  "كم تكلفة الأعلاف؟",
  "ما الولادات المتوقعة؟",
  "ما البيانات الناقصة في مزرعتي؟",
];
function answer(question: string, ins: CowAiInsights): string {
  const q = question.trim();
  if (/حليب|إنتاج/.test(q)) {
    const change = ins.milkChangePercent == null
      ? "لا يوجد أسبوع سابق للمقارنة بعد."
      : `التغيّر عن الأسبوع الماضي: ${ins.milkChangePercent > 0 ? "+" : ""}${ins.milkChangePercent}٪.`;
    return `إنتاج هذا الأسبوع: ${ins.milkThisWeekLiters} لتر (الأسبوع الماضي: ${ins.milkLastWeekLiters} لتر). ${change}`;
  }
  if (/متابعة|لقاح|صح/.test(q)) {
    if (!ins.followUps.length)
      return "لا توجد متابعات صحية أو لقاحات مستحقة خلال الأسبوعين القادمين حسب سجلاتك.";
    return "أبقار تحتاج متابعة:\n" + ins.followUps.map((f) =>
      `• ${f.cowLabel}: ${f.reason} — ${f.dueOn}${f.overdue ? " (متأخر)" : ""}`).join("\n")
      + "\nلأي قرار صحي استشر الطبيب البيطري.";
  }
  if (/علف|تكلفة|مصروف/.test(q)) {
    return ins.feedCost == null
      ? "لا توجد مصروفات أعلاف مسجلة ولا أسعار وحدة للأعلاف بعد، فلا يمكن حساب التكلفة."
      : `تكلفة الأعلاف المسجلة: ${ins.feedCost}. أصناف منخفضة المخزون: ${ins.lowStockCount}.`;
  }
  if (/ولادة|حمل|تلقيح/.test(q)) {
    if (!ins.upcomingCalvings.length) return "لا توجد ولادات متوقعة مسجلة قادمة.";
    return "الولادات المتوقعة:\n" + ins.upcomingCalvings
      .map((c) => `• ${c.cowLabel}: ${c.expectedOn}`).join("\n");
  }
  if (/ناقص|بيانات/.test(q)) {
    return ins.missingDataHints.length
      ? "بيانات ناقصة في مزرعتك:\n" + ins.missingDataHints.map((h) => `• ${h}`).join("\n")
      : "بيانات مزرعتك الأساسية مكتملة حسب السجلات الحالية.";
  }
  return "يمكنني الإجابة من بيانات مزرعتك عن: إنتاج الحليب، الأبقار التي تحتاج متابعة، " +
    "تكلفة الأعلاف، الولادات المتوقعة، والبيانات الناقصة. جرّب أحد الأسئلة الجاهزة.";
}
export default function CowAi() {
  const { theme } = useTheme();
  const today = todayIso();
  const { loading, error, farmId, data } = useFarmData(async (id) => {
    const [cows, milk, health, vaccinations, finance, feedItems, breeding] =
      await Promise.all([
        cowRepository.list(id),
        milkBulkRepository.recent(id, addDays(today, -13)),
        healthRepository.records(id),
        healthRepository.vaccinations(id),
        financeRepository.list(id),
        feedRepository.items(id),
        breedingRepository.list(id),
      ]);
    return buildCowAiInsights({
      today,
      milk: milk.map((m: any) => ({ recordedOn: m.recorded_on,
        quantityLiters: Number(m.quantity_liters) })),
      cows: cows.map((c: any) => ({ id: c.id, label: cowLabel(cows, c.id),
        breed: c.breed, birthDate: c.birth_date })),
      health: health.map((h: any) => ({ cowId: h.cow_id,
        cowLabel: cowLabel(cows, h.cow_id), title: h.title, followUpOn: h.follow_up_on })),
      vaccinations: vaccinations.map((v: any) => ({ cowId: v.cow_id,
        cowLabel: cowLabel(cows, v.cow_id), vaccineName: v.vaccine_name,
        nextDueOn: v.next_due_on })),
      finance: finance.map((t: any) => ({ kind: t.kind, amount: Number(t.amount),
        currency: t.currency, category: t.category })),
      feedItems: feedItems.map((f: any) => ({ quantity: Number(f.quantity),
        unitPrice: f.unit_price, lowStockThreshold: f.low_stock_threshold })),
      breeding: breeding.map((b: any) => ({ cowLabel: cowLabel(cows, b.cow_id),
        kind: b.kind, expectedCalvingOn: b.expected_calving_on })),
    });
  });
  const [question, setQuestion] = useState("");
  const [reply, setReply] = useState("");
  const ask = (q: string) => {
    if (!data) { setReply("بيانات مزرعتك غير جاهزة بعد. أنشئ مزرعة وسجّل بياناتك أولاً."); return; }
    setReply(answer(q, data));
  };
  return (
    <Screen title="Cow AI" subtitle="مساعد يعتمد على بيانات مزرعتك المصرح بها فقط">
      <ConfigBanner />
      <GlassCard>
        <Text style={{ color: theme.accent, fontFamily: fonts.arabicBold }}>تنبيه مهم</Text>
        <BodyText>{DISCLAIMER}</BodyText>
      </GlassCard>
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} /> : null}
      {!loading && !farmId ? <EmptyState title="لا توجد مزرعة بعد"
        body="أنشئ مزرعتك وسجّل أبقارك وإنتاجك ليحلل Cow AI بياناتك الحقيقية." /> : null}
      <SectionTitle>اسأل عن مزرعتك</SectionTitle>
      {QUESTIONS.map((q) => (
        <PrimaryButton key={q} label={q} onPress={() => { setQuestion(q); ask(q); }} />
      ))}
      <GlassCard>
        <Field label="أو اكتب سؤالك" value={question} onChangeText={setQuestion}
          placeholder="مثال: كم إنتاج الحليب هذا الأسبوع؟" />
      </GlassCard>
      <PrimaryButton label="اسأل Cow AI" onPress={() => ask(question)} />
      {reply ? (
        <GlassCard>
          <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>Cow AI</Text>
          <BodyText>{reply}</BodyText>
        </GlassCard>
      ) : null}
    </Screen>
  );
}
