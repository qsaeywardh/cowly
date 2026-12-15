import React, { useState } from "react";
import { ConfigBanner, EmptyState, ErrorState, GlassCard, LoadingState,
  PrimaryButton, Screen } from "../../src/components/ui";
import { BodyText, Choice, Field, SectionTitle, SuccessCard, todayIso }
  from "../../src/components/forms";
import { useFarmData } from "../../src/lib/useFarmData";
import { reportRepository } from "../../src/lib/repositories";
import { exportCsv, exportPdf } from "../../src/lib/exportReports";
import { addDays, isValidDateString } from "@cowly/shared";

type Kind = "milk" | "finance" | "cows";
export default function Reports() {
  const { loading, error, farmId } = useFarmData(async () => ({}));
  const [kind, setKind] = useState<Kind>("milk");
  const [from, setFrom] = useState(addDays(todayIso(), -29));
  const [to, setTo] = useState(todayIso());
  const [msg, setMsg] = useState(""); const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);

  const build = async (): Promise<{ title: string; headers: string[]; rows: unknown[][] }> => {
    if (!farmId) throw new Error("أنشئ مزرعة أولاً.");
    if (!isValidDateString(from) || !isValidDateString(to) || from > to)
      throw new Error("أدخل فترة تاريخ صحيحة.");
    if (kind === "milk") {
      const rows = await reportRepository.milkRange(farmId, from, to);
      return {
        title: `تقرير إنتاج الحليب ${from} إلى ${to}`,
        headers: ["التاريخ", "الحلبة", "البقرة", "الكمية (لتر)", "الدهن ٪", "البروتين ٪"],
        rows: rows.map((r: any) => [r.recorded_on,
          r.session === "morning" ? "صباحي" : r.session === "evening" ? "مسائي" : r.session,
          r.cows ? (r.cows.name || r.cows.tag_number) : "إجمالي القطيع",
          r.quantity_liters, r.fat_percent ?? "", r.protein_percent ?? ""]),
      };
    }
    if (kind === "finance") {
      const rows = await reportRepository.financeRange(farmId, from, to);
      return {
        title: `التقرير المالي ${from} إلى ${to}`,
        headers: ["التاريخ", "النوع", "الفئة", "المبلغ", "العملة", "ملاحظات"],
        rows: rows.map((r: any) => [r.occurred_on, r.kind, r.category ?? "",
          r.amount, r.currency, r.notes ?? ""]),
      };
    }
    const cows = await reportRepository.cows(farmId);
    return {
      title: "تقرير الأبقار",
      headers: ["الرقم", "الاسم", "السلالة", "الجنس", "تاريخ الميلاد", "الوزن (كغ)", "الحالة"],
      rows: cows.map((c: any) => [c.tag_number, c.name ?? "", c.breed ?? "",
        c.sex === "female" ? "أنثى" : "ذكر", c.birth_date ?? "",
        c.weight_kg ?? "", c.status]),
    };
  };
  const run = async (format: "csv" | "pdf") => {
    setMsg(""); setOk(""); setBusy(true);
    try {
      const report = await build();
      if (format === "csv")
        await exportCsv(`cowly-${kind}-${from}-${to}`, report.headers, report.rows);
      else await exportPdf(report.title, report.headers, report.rows);
      setOk(`تم إنشاء التقرير (${report.rows.length} صف) وفتح نافذة المشاركة.`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "تعذّر إنشاء التقرير");
    } finally { setBusy(false); }
  };

  return (
    <Screen title="التقارير والتصدير"
      subtitle="صدّر بيانات مزرعتك الحقيقية CSV لبرنامج Excel أو PDF للمشاركة">
      <ConfigBanner />
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} /> : null}
      {!loading && !farmId ? (
        <EmptyState title="لا توجد مزرعة بعد" body="أنشئ مزرعتك أولاً لتصدير تقاريرها." />
      ) : null}
      {msg ? <ErrorState message={msg} /> : null}
      <SuccessCard message={ok} />
      <GlassCard>
        <Choice label="نوع التقرير" value={kind} onChange={setKind} options={[
          ["milk", "إنتاج الحليب"], ["finance", "المالية"], ["cows", "الأبقار"]]} />
        <Field label="من تاريخ (YYYY-MM-DD)" value={from} onChangeText={setFrom} />
        <Field label="إلى تاريخ (YYYY-MM-DD)" value={to} onChangeText={setTo} />
        <BodyText>تقرير الأبقار يعرض القطيع الحالي كاملاً دون فترة.</BodyText>
      </GlassCard>
      <PrimaryButton label={busy ? "جارٍ الإنشاء…" : "تصدير CSV (Excel)"}
        disabled={busy} onPress={() => run("csv")} />
      <PrimaryButton label={busy ? "جارٍ الإنشاء…" : "تصدير PDF"}
        disabled={busy} onPress={() => run("pdf")} />
      <SectionTitle>ملاحظة</SectionTitle>
      <BodyText>
        يُنشأ الملف على جهازك من بيانات مزرعتك فقط ثم تُفتح نافذة مشاركة النظام؛
        لا يُرفع التقرير إلى أي خادم آخر.
      </BodyText>
    </Screen>
  );
}
