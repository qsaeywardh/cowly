import React, { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";
import { ConfigBanner, EmptyState, ErrorState, GlassCard, LoadingState,
  PrimaryButton, Screen, StatCard } from "../../src/components/ui";
import { BodyText, Choice, Field, SectionTitle, SuccessCard, ToggleRow, num, todayIso } from "../../src/components/forms";
import { useTheme, fonts } from "../../src/theme";
import { dairyRepository, linkRepository, profileRepository }
  from "../../src/lib/repositories";
import { useProfile } from "../../src/lib/useProfile";
import { isSupabaseConfigured } from "../../src/lib/supabase";
import { addDays, isValidDateString, summarizeDeliveries } from "@cowly/shared";

const LINK_AR: Record<string, string> = {
  pending: "بانتظار موافقة المزرعة", approved: "معتمد",
  rejected: "مرفوض", revoked: "منتهٍ",
};
const INV_AR: Record<string, string> = {
  draft: "مسودة", issued: "صادرة", paid: "مدفوعة", overdue: "متأخرة", cancelled: "ملغاة",
};
export default function DairyPortal() {
  const { theme } = useTheme();
  const { profile, role } = useProfile();
  const [links, setLinks] = useState<any[]>([]);
  const [farms, setFarms] = useState<any[]>([]);
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [msg, setMsg] = useState(""); const [ok, setOk] = useState("");
  const [orgName, setOrgName] = useState(""); const [phone, setPhone] = useState("");
  const [city, setCity] = useState(""); const [bio, setBio] = useState("");
  const [visible, setVisible] = useState(false);
  const [contractNotes, setContractNotes] = useState("");
  const [dFarm, setDFarm] = useState(""); const [dQty, setDQty] = useState("");
  const [dFat, setDFat] = useState(""); const [dProtein, setDProtein] = useState("");
  const [dDate, setDDate] = useState(todayIso());
  const [invFarm, setInvFarm] = useState(""); const [invTotal, setInvTotal] = useState("");
  const [invCurrency, setInvCurrency] = useState("SYP"); const [invNumber, setInvNumber] = useState("");
  const [period, setPeriod] = useState<"30" | "90" | "365">("30");

  const load = useCallback(async () => {
    if (!isSupabaseConfigured) { setLoading(false); return; }
    setLoading(true);
    try {
      const [l, f, d, inv] = await Promise.all([
        linkRepository.myDairyLinks().catch(() => []),
        linkRepository.discoverableFarms().catch(() => []),
        dairyRepository.deliveries().catch(() => []),
        dairyRepository.invoices().catch(() => []),
      ]);
      setLinks(l); setFarms(f); setDeliveries(d); setInvoices(inv);
    } catch (e) { setMsg(e instanceof Error ? e.message : "تعذّر التحميل"); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!profile) return;
    setOrgName(profile.organization_name ?? profile.full_name ?? "");
    setPhone(profile.phone ?? ""); setCity(profile.city ?? "");
    setBio(profile.bio ?? ""); setVisible(Boolean(profile.is_directory_visible));
  }, [profile]);
  const approved = links.filter((l) => l.status === "approved");
  const today = todayIso();
  const totals = summarizeDeliveries(deliveries.map((d: any) => ({
    farmId: d.farm_id, farmName: d.farms?.name ?? "مزرعة",
    deliveredOn: d.delivered_on, quantityLiters: Number(d.quantity_liters),
    fatPercent: d.fat_percent, proteinPercent: d.protein_percent,
  })), addDays(today, -Number(period) + 1), today);
  const fail = (e: unknown) => setMsg(e instanceof Error ? e.message : "تعذّر الحفظ");

  return (
    <Screen title="بوابة شركة الألبان"
      subtitle="ارتبط بالمزارع بموافقتها وسجّل التسليمات والجودة والفواتير">
      <ConfigBanner />
      {loading ? <LoadingState /> : null}
      {msg ? <ErrorState message={msg} /> : null}
      <SuccessCard message={ok} />
      {profile && role !== "dairy_company" && role !== "platform_admin" ? (
        <EmptyState title="هذه البوابة لشركات الألبان"
          body="حسابك الحالي ليس حساب شركة ألبان، لذلك لن تظهر هنا تسليمات أو روابط مزارع." />
      ) : null}

      <SectionTitle>ملف الشركة</SectionTitle>
      <GlassCard>
        <Field label="اسم الشركة" value={orgName} onChangeText={setOrgName} />
        <Field label="الهاتف" value={phone} onChangeText={setPhone} />
        <Field label="المدينة" value={city} onChangeText={setCity} />
        <Field label="نبذة" value={bio} onChangeText={setBio} multiline />
        <ToggleRow label="إظهار الشركة في الدليل للمزارع" value={visible}
          onChange={setVisible} />
      </GlassCard>
      <PrimaryButton label="حفظ ملف الشركة" onPress={async () => {
        setMsg(""); setOk("");
        try {
          await profileRepository.updateMine({
            organization_name: orgName.trim() || null, phone: phone.trim() || null,
            city: city.trim() || null, bio: bio.trim() || null,
            is_directory_visible: visible,
          });
          setOk("حُفظ ملف الشركة.");
        } catch (e) { fail(e); }
      }} />

      <SectionTitle>روابط المزارع</SectionTitle>
      {links.length === 0
        ? <EmptyState title="لا روابط بعد"
            body="اطلب الارتباط بمزرعة قابلة للاكتشاف؛ لا تصل إلى تسليماتها قبل موافقة مالكها." />
        : null}
      {links.map((l) => (
        <GlassCard key={l.id}>
          <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>
            {l.farms?.name ?? "مزرعة"}</Text>
          <BodyText>{LINK_AR[l.status] ?? l.status}</BodyText>
          {l.contract_notes ? <BodyText>{l.contract_notes}</BodyText> : null}
        </GlassCard>
      ))}
      <Field label="ملاحظات العقد عند طلب الارتباط" value={contractNotes}
        onChangeText={setContractNotes} multiline />
      {farms.filter((f) => !links.some((l) => l.farm_id === f.id)).map((f) => (
        <GlassCard key={f.id}>
          <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>{f.name}</Text>
          <BodyText>{[f.city, f.country].filter(Boolean).join(" · ") || "—"}</BodyText>
          <PrimaryButton label="طلب ارتباط" onPress={async () => {
            setMsg(""); setOk("");
            try {
              await linkRepository.requestDairyLink(f.id, contractNotes.trim() || undefined);
              setOk(`أُرسل طلب الارتباط إلى ${f.name} وبانتظار موافقة مالكها.`);
              load();
            } catch (e) { fail(e); }
          }} />
        </GlassCard>
      ))}

      <SectionTitle>مجاميع التسليمات حسب المزرعة</SectionTitle>
      <Choice label="الفترة" value={period} onChange={setPeriod} options={[
        ["30", "آخر ٣٠ يوماً"], ["90", "آخر ٩٠ يوماً"], ["365", "آخر سنة"]]} />
      {totals.length === 0
        ? <EmptyState title="لا تسليمات في هذه الفترة"
            body="سجّل أول تسليم من مزرعة معتمدة لتظهر المجاميع هنا." />
        : null}
      {totals.map((t) => (
        <View key={t.farmId} style={{ gap: 12 }}>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <StatCard label={`${t.farmName} (لتر)`} value={String(t.totalLiters)} />
            <StatCard label="عدد التسليمات" value={String(t.deliveries)} />
          </View>
          <BodyText>{`متوسط الدهن: ${t.avgFatPercent ?? "غير مسجل"}٪ · متوسط البروتين: ${
            t.avgProteinPercent ?? "غير مسجل"}٪`}</BodyText>
        </View>
      ))}

      <SectionTitle>تسجيل تسليم حليب</SectionTitle>
      {approved.length === 0
        ? <EmptyState title="لا مزارع معتمدة بعد"
            body="بعد موافقة مزرعة على ارتباطك يمكنك تسجيل تسليماتها هنا." />
        : (<>
          <GlassCard>
            <Choice label="المزرعة" value={dFarm || approved[0].farm_id} onChange={setDFarm}
              options={approved.map((l: any): [string, string] =>
                [l.farm_id, l.farms?.name ?? "مزرعة"])} />
            <Field label="الكمية (لتر) *" value={dQty} onChangeText={setDQty}
              keyboardType="decimal-pad" />
            <Field label="نسبة الدهن ٪" value={dFat} onChangeText={setDFat}
              keyboardType="decimal-pad" />
            <Field label="نسبة البروتين ٪" value={dProtein} onChangeText={setDProtein}
              keyboardType="decimal-pad" />
            <Field label="تاريخ التسليم (YYYY-MM-DD)" value={dDate} onChangeText={setDDate} />
          </GlassCard>
          <PrimaryButton label="حفظ التسليم" onPress={async () => {
            setMsg(""); setOk("");
            const farmId = dFarm || approved[0].farm_id;
            const link = approved.find((l: any) => l.farm_id === farmId);
            const qty = num(dQty);
            if (!Number.isFinite(qty) || qty < 0 || !isValidDateString(dDate)) {
              setMsg("أدخل كمية وتاريخاً صحيحين."); return;
            }
            try {
              await dairyRepository.addDelivery({
                farm_id: farmId, dairy_link_id: link?.id ?? null,
                quantity_liters: qty,
                fat_percent: dFat ? num(dFat) : null,
                protein_percent: dProtein ? num(dProtein) : null,
                delivered_on: dDate,
              });
              setOk("حُفظ التسليم."); setDQty(""); load();
            } catch (e) { fail(e); }
          }} />
        </>)}
      {deliveries.slice(0, 30).map((d: any) => (
        <GlassCard key={d.id}>
          <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>
            {d.farms?.name ?? "مزرعة"} · {d.quantity_liters} لتر</Text>
          <BodyText>{`${d.delivered_on}${
            d.fat_percent != null ? ` · دهن ${d.fat_percent}٪` : ""}${
            d.protein_percent != null ? ` · بروتين ${d.protein_percent}٪` : ""}`}</BodyText>
        </GlassCard>
      ))}

      <SectionTitle>فواتير التسليمات والمدفوعات</SectionTitle>
      {approved.length > 0 ? (<>
        <GlassCard>
          <Choice label="المزرعة" value={invFarm || approved[0].farm_id}
            onChange={setInvFarm}
            options={approved.map((l: any): [string, string] =>
              [l.farm_id, l.farms?.name ?? "مزرعة"])} />
          <Field label="رقم الفاتورة" value={invNumber} onChangeText={setInvNumber} />
          <Field label="الإجمالي *" value={invTotal} onChangeText={setInvTotal}
            keyboardType="decimal-pad" />
          <Field label="العملة" value={invCurrency} onChangeText={setInvCurrency} />
        </GlassCard>
        <PrimaryButton label="إصدار فاتورة" onPress={async () => {
          setMsg(""); setOk("");
          const total = num(invTotal);
          if (!Number.isFinite(total) || total < 0) { setMsg("أدخل إجمالياً صحيحاً."); return; }
          try {
            await dairyRepository.addInvoice({
              farm_id: invFarm || approved[0].farm_id,
              number: invNumber.trim() || null, total,
              currency: invCurrency.trim() || "SYP", status: "issued",
              issued_on: todayIso(),
            });
            setOk("أُصدرت الفاتورة."); setInvTotal(""); load();
          } catch (e) { fail(e); }
        }} />
      </>) : null}
      {invoices.length === 0
        ? <EmptyState title="لا فواتير بعد" body="ستظهر هنا فواتيرك للمزارع المعتمدة وحالة دفعها." />
        : null}
      {invoices.map((inv: any) => (
        <GlassCard key={inv.id}>
          <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>
            {inv.farms?.name ?? "مزرعة"} · {inv.total} {inv.currency}</Text>
          <BodyText>{`${inv.number ? `فاتورة ${inv.number} · ` : ""}${
            INV_AR[inv.status] ?? inv.status}`}</BodyText>
          {inv.status !== "paid" && inv.status !== "cancelled" ? (
            <PrimaryButton label="تحديد كمدفوعة" onPress={async () => {
              try { await dairyRepository.setInvoiceStatus(inv.id, "paid"); load(); }
              catch (e) { fail(e); }
            }} />
          ) : null}
        </GlassCard>
      ))}
    </Screen>
  );
}
