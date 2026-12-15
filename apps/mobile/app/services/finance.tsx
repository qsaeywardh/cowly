import React, { useState } from "react";
import { Text, View } from "react-native";
import { ConfigBanner, EmptyState, ErrorState, GlassCard, LoadingState,
  PrimaryButton, Screen, StatCard } from "../../src/components/ui";
import { BodyText, Choice, Field, SectionTitle, SuccessCard, num, todayIso }
  from "../../src/components/forms";
import { useTheme, fonts } from "../../src/theme";
import { useFarmData } from "../../src/lib/useFarmData";
import { financeRepository } from "../../src/lib/repositories";
import { financeMonthlySeries, summarizeFinance, isValidDateString, type FinanceKind } from "@cowly/shared";
import { BarChart } from "../../src/components/charts";

const KINDS: [FinanceKind, string][] = [
  ["income", "إيراد"], ["milk_sale", "بيع حليب"], ["sale", "بيع"],
  ["expense", "مصروف"], ["purchase", "شراء"], ["salary", "رواتب"],
];
const kindLabel = (k: string) => KINDS.find(([v]) => v === k)?.[1] ?? k;
const INV_STATUS: [string, string][] = [
  ["draft", "مسودة"], ["issued", "صادرة"], ["paid", "مدفوعة"],
  ["overdue", "متأخرة"], ["cancelled", "ملغاة"],
];
export default function Finance() {
  const { theme } = useTheme();
  const { loading, error, farmId, data, reload } = useFarmData(async (id) => ({
    tx: await financeRepository.list(id),
    invoices: await financeRepository.invoices(id),
  }));
  const [kind, setKind] = useState<FinanceKind>("expense");
  const [amount, setAmount] = useState(""); const [category, setCategory] = useState("");
  const [currency, setCurrency] = useState("SYP"); const [date, setDate] = useState(todayIso());
  const [notes, setNotes] = useState("");
  const [invRecipient, setInvRecipient] = useState(""); const [invTotal, setInvTotal] = useState("");
  const [invNumber, setInvNumber] = useState(""); const [invStatus, setInvStatus] = useState("issued");
  const [invDue, setInvDue] = useState("");
  const [msg, setMsg] = useState(""); const [ok, setOk] = useState("");
  const summaries = summarizeFinance((data?.tx ?? []).map((t: any) => ({
    kind: t.kind, amount: Number(t.amount), currency: t.currency, category: t.category,
  })));
  const fail = (e: unknown) => setMsg(e instanceof Error ? e.message : "تعذّر الحفظ");
  return (
    <Screen title="الإدارة المالية" subtitle="الإيرادات والمصروفات والفواتير والأرباح والخسائر من بياناتك الفعلية">
      <ConfigBanner />
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} /> : null}
      {!loading && !farmId ? <EmptyState title="لا توجد مزرعة بعد"
        body="أنشئ مزرعتك أولاً لإدارة ماليتها." /> : null}
      {msg ? <ErrorState message={msg} /> : null}
      <SuccessCard message={ok} />

      <SectionTitle>الملخص (حسب العملة)</SectionTitle>
      {summaries.length === 0
        ? <EmptyState title="لا عمليات مالية بعد" body="سجّل أول إيراد أو مصروف لحساب الربح والخسارة." />
        : summaries.map((s) => (
          <View key={s.currency} style={{ gap: 12 }}>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <StatCard label={`الإيرادات (${s.currency})`} value={String(s.income)} />
              <StatCard label={`المصروفات (${s.currency})`} value={String(s.expenses)} />
            </View>
            <StatCard label={s.profit >= 0 ? `الربح (${s.currency})` : `الخسارة (${s.currency})`}
              value={String(Math.abs(s.profit))} />
            <GlassCard>
              <BodyText>{Object.entries(s.byCategory)
                .map(([c, v]) => `${c}: ${v}`).join("\n")}</BodyText>
            </GlassCard>
          </View>
        ))}

      <SectionTitle>الإيرادات والمصروفات شهرياً</SectionTitle>
      {financeMonthlySeries((data?.tx ?? []).map((t: any) => ({
        kind: t.kind, amount: Number(t.amount), currency: t.currency,
        category: t.category, occurredOn: t.occurred_on,
      })), 6, todayIso()).reduce<{ currency: string; points: any[] }[]>((acc, m) => {
        const group = acc.find((g) => g.currency === m.currency)
          ?? acc[acc.push({ currency: m.currency, points: [] }) - 1];
        group.points.push({ label: m.month.slice(2), value: m.income, value2: m.expenses });
        return acc;
      }, []).map((g) => (
        <BarChart key={g.currency} title={`آخر ٦ أشهر (${g.currency})`} points={g.points} />
      ))}
      {(data?.tx ?? []).length === 0
        ? <EmptyState title="لا بيانات للرسم" body="سجّل عمليات مالية لتظهر الإيرادات والمصروفات الشهرية." />
        : null}
      <SectionTitle>عملية مالية جديدة</SectionTitle>
      <GlassCard>
        <Choice label="النوع" value={kind} onChange={setKind} options={KINDS} />
        <Field label="المبلغ *" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
        <Field label="العملة" value={currency} onChangeText={setCurrency} placeholder="SYP" />
        <Field label="الفئة" value={category} onChangeText={setCategory}
          placeholder="مثال: أعلاف، حليب، رواتب" />
        <Field label="التاريخ (YYYY-MM-DD)" value={date} onChangeText={setDate} />
        <Field label="ملاحظات" value={notes} onChangeText={setNotes} multiline />
      </GlassCard>
      <PrimaryButton label="حفظ العملية" onPress={async () => {
        setMsg(""); setOk("");
        const value = num(amount);
        if (!farmId) { setMsg("أنشئ مزرعة أولاً."); return; }
        if (!Number.isFinite(value) || value < 0 || !isValidDateString(date)) {
          setMsg("أدخل مبلغاً وتاريخاً صحيحين."); return;
        }
        try {
          await financeRepository.add({
            farm_id: farmId, kind, amount: value, currency: currency.trim() || "SYP",
            category: category.trim() || null, occurred_on: date,
            notes: notes.trim() || null,
          });
          setOk("تم حفظ العملية المالية."); setAmount(""); setNotes(""); reload();
        } catch (e) { fail(e); }
      }} />

      <SectionTitle>العمليات</SectionTitle>
      {(data?.tx ?? []).map((t: any) => (
        <GlassCard key={t.id}>
          <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>
            {kindLabel(t.kind)} · {t.amount} {t.currency}</Text>
          <BodyText>{`${t.occurred_on}${t.category ? ` · ${t.category}` : ""}${
            t.notes ? `\n${t.notes}` : ""}`}</BodyText>
        </GlassCard>
      ))}

      <SectionTitle>فاتورة جديدة</SectionTitle>
      <GlassCard>
        <Field label="المستلم" value={invRecipient} onChangeText={setInvRecipient} />
        <Field label="رقم الفاتورة" value={invNumber} onChangeText={setInvNumber} />
        <Field label="الإجمالي *" value={invTotal} onChangeText={setInvTotal}
          keyboardType="decimal-pad" />
        <Choice label="الحالة" value={invStatus} onChange={setInvStatus} options={INV_STATUS} />
        <Field label="تاريخ الاستحقاق (اختياري)" value={invDue} onChangeText={setInvDue}
          placeholder="YYYY-MM-DD" />
      </GlassCard>
      <PrimaryButton label="حفظ الفاتورة" onPress={async () => {
        setMsg(""); setOk("");
        const total = num(invTotal);
        if (!farmId || !Number.isFinite(total) || total < 0
          || (invDue && !isValidDateString(invDue))) {
          setMsg("أدخل إجمالياً صحيحاً وتاريخ استحقاق صحيحاً."); return;
        }
        try {
          await financeRepository.addInvoice({
            farm_id: farmId, recipient_name: invRecipient.trim() || null,
            number: invNumber.trim() || null, total, currency: currency.trim() || "SYP",
            status: invStatus, issued_on: todayIso(), due_on: invDue || null,
          });
          setOk("تم حفظ الفاتورة."); setInvTotal(""); reload();
        } catch (e) { fail(e); }
      }} />
      <SectionTitle>الفواتير</SectionTitle>
      {(data?.invoices ?? []).length === 0
        ? <EmptyState title="لا فواتير بعد" body="ستظهر هنا فواتير مزرعتك وحالاتها." /> : null}
      {(data?.invoices ?? []).map((inv: any) => (
        <GlassCard key={inv.id}>
          <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>
            {inv.number ? `فاتورة ${inv.number} · ` : ""}{inv.total} {inv.currency}</Text>
          <BodyText>{`${inv.recipient_name ?? ""} · ${
            INV_STATUS.find(([v]) => v === inv.status)?.[1] ?? inv.status}${
            inv.due_on ? ` · الاستحقاق: ${inv.due_on}` : ""}`}</BodyText>
          {inv.status !== "paid" && inv.status !== "cancelled" ? (
            <PrimaryButton label="تحديد كمدفوعة" onPress={async () => {
              try {
                await financeRepository.setInvoiceStatus(inv.id, "paid");
                setOk("حُدّثت حالة الفاتورة."); reload();
              } catch (e) { fail(e); }
            }} />) : null}
        </GlassCard>
      ))}
    </Screen>
  );
}
