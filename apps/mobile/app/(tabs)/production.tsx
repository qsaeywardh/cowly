import React, { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { ConfigBanner, EmptyState, ErrorState, GlassCard, LoadingState,
  PrimaryButton, Screen, StatCard } from "../../src/components/ui";
import { BodyText, Choice, Field, SectionTitle, SuccessCard, num, todayIso }
  from "../../src/components/forms";
import { useTheme, fonts } from "../../src/theme";
import { useFarmData } from "../../src/lib/useFarmData";
import { cowRepository, milkBulkRepository, milkRepository } from "../../src/lib/repositories";
import { BarChart } from "../../src/components/charts";
import { enqueueMutation, syncQueue } from "../../src/lib/offlineQueue";
import { addDays, isValidDateString, milkDailySeries, summarizeMilk } from "@cowly/shared";

export default function Production() {
  const { theme } = useTheme();
  const { loading, error, farmId, data, reload } = useFarmData(async (id) => ({
    today: await milkRepository.today(id),
    cows: await cowRepository.list(id),
    recent: await milkBulkRepository.recent(id, addDays(todayIso(), -29)),
  }));
  const [chartDays, setChartDays] = useState<"14" | "30">("14");
  const cows = data?.cows ?? [];
  const [qty, setQty] = useState("");
  const [session, setSession] = useState<"morning" | "evening">("morning");
  const [bulkSession, setBulkSession] = useState<"morning" | "evening">("morning");
  const [bulkDate, setBulkDate] = useState(todayIso());
  const [bulk, setBulk] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState(""); const [ok, setOk] = useState("");
  const summary = summarizeMilk((data?.today ?? []).map((m: any) => ({
    farmId: farmId ?? "", cowId: m.cow_id, recordedOn: m.recorded_on,
    session: m.session, quantityLiters: Number(m.quantity_liters),
  })));
  const sessionChoice = (value: "morning" | "evening",
    onChange: (v: "morning" | "evening") => void) => (
    <Choice label="الحلبة" value={value} onChange={onChange}
      options={[["morning", "صباحي"], ["evening", "مسائي"]]} />
  );
  return (
    <Screen title="الإنتاج" subtitle="تسجيل إنتاج الحليب الصباحي والمسائي">
      <ConfigBanner />
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} /> : null}
      <View style={{ flexDirection: "row", gap: 12 }}>
        <StatCard label="صباحي اليوم (لتر)" value={String(summary.morningLiters)} />
        <StatCard label="مسائي اليوم (لتر)" value={String(summary.eveningLiters)} />
      </View>
      {msg ? <ErrorState message={msg} /> : null}
      <SuccessCard message={ok} />

      <Choice label="رسم الإنتاج اليومي" value={chartDays} onChange={setChartDays}
        options={[["14", "آخر ١٤ يوماً"], ["30", "آخر ٣٠ يوماً"]]} />
      <BarChart title={`إنتاج الحليب اليومي (آخر ${chartDays} يوماً)`} unit="لتر"
        points={milkDailySeries((data?.recent ?? []).map((m: any) => ({
          recordedOn: m.recorded_on, quantityLiters: Number(m.quantity_liters),
        })), todayIso(), Number(chartDays)).map((d) => ({
          label: d.date.slice(5), value: d.total,
        }))} />
      <SectionTitle>إنتاج إجمالي سريع</SectionTitle>
      <GlassCard>
        {sessionChoice(session, setSession)}
        <TextInput placeholder="الكمية باللتر" keyboardType="decimal-pad"
          value={qty} onChangeText={setQty} placeholderTextColor={theme.muted}
          style={{ borderWidth: 1, borderColor: theme.border, borderRadius: 14,
            padding: 14, color: theme.text, fontFamily: fonts.arabic }} />
      </GlassCard>
      <PrimaryButton label="تسجيل الإنتاج" onPress={async () => {
        setMsg(""); setOk("");
        const value = num(qty);
        if (!farmId) { setMsg("أنشئ مزرعة واربط الخادم أولاً."); return; }
        if (!Number.isFinite(value) || value < 0) { setMsg("أدخل كمية صحيحة."); return; }
        await enqueueMutation("milk_record.create", {
          farm_id: farmId, recorded_on: todayIso(), session, quantity_liters: value,
        });
        const r = await syncQueue();
        setOk(r.synced ? "تم التسجيل والمزامنة." : "حُفظ محلياً وسيُزامَن عند عودة الاتصال.");
        setQty(""); reload();
      }} />

      <SectionTitle>إدخال جماعي لكل بقرة</SectionTitle>
      <BodyText>أدخل كمية كل بقرة في حلبة واحدة؛ تُترك الفارغة دون تسجيل.</BodyText>
      {cows.length === 0
        ? <EmptyState title="لا توجد أبقار بعد" body="أضف أبقارك أولاً لاستخدام الإدخال الجماعي." />
        : (<>
          <GlassCard>
            {sessionChoice(bulkSession, setBulkSession)}
            <Field label="التاريخ (YYYY-MM-DD)" value={bulkDate} onChangeText={setBulkDate} />
            {cows.map((c: any) => (
              <Field key={c.id} label={`${c.name || `بقرة ${c.tag_number}`} (لتر)`}
                value={bulk[c.id] ?? ""} keyboardType="decimal-pad" placeholder="0"
                onChangeText={(v) => setBulk((prev) => ({ ...prev, [c.id]: v }))} />
            ))}
          </GlassCard>
          <PrimaryButton label="حفظ الإدخال الجماعي" onPress={async () => {
            setMsg(""); setOk("");
            if (!farmId) { setMsg("أنشئ مزرعة أولاً."); return; }
            if (!isValidDateString(bulkDate)) { setMsg("أدخل تاريخاً صحيحاً."); return; }
            const entries = cows
              .map((c: any) => ({ cow: c, value: num(bulk[c.id] ?? "") }))
              .filter((e) => (bulk[e.cow.id] ?? "").trim() !== "");
            if (!entries.length) { setMsg("أدخل كمية بقرة واحدة على الأقل."); return; }
            if (entries.some((e) => !Number.isFinite(e.value) || e.value < 0)) {
              setMsg("تحقق من الكميات المدخلة."); return;
            }
            for (const e of entries) {
              await enqueueMutation("milk_record.create", {
                farm_id: farmId, cow_id: e.cow.id, recorded_on: bulkDate,
                session: bulkSession, quantity_liters: e.value,
              });
            }
            const r = await syncQueue();
            setOk(r.synced >= entries.length
              ? `تم تسجيل إنتاج ${entries.length} بقرة ومزامنته.`
              : `حُفظ إنتاج ${entries.length} بقرة محلياً وسيُزامَن عند عودة الاتصال.`);
            setBulk({}); reload();
          }} />
        </>)}
      <Text style={{ color: theme.muted, fontFamily: fonts.arabic }}>
        إنتاج اليوم الإجمالي: {summary.totalLiters} لتر من {summary.producingCows} بقرة منتجة.
      </Text>
    </Screen>
  );
}
