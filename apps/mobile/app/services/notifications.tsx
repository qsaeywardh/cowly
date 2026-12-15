import React, { useCallback, useEffect, useState } from "react";
import { Text } from "react-native";
import { ConfigBanner, EmptyState, ErrorState, GlassCard, LoadingState,
  PrimaryButton, Screen } from "../../src/components/ui";
import { BodyText, SectionTitle, SuccessCard, ToggleRow }
  from "../../src/components/forms";
import { useTheme, fonts } from "../../src/theme";
import { breedingRepository, farmRepository, healthRepository,
  notificationRepository } from "../../src/lib/repositories";
import { registerPushToken, scheduleFarmReminders } from "../../src/lib/push";
import { isSupabaseConfigured } from "../../src/lib/supabase";

const KIND_TOGGLES: [string, string][] = [
  ["vaccinations", "تنبيهات اللقاحات والمتابعات الصحية"],
  ["calving", "تنبيهات الولادات المتوقعة"],
  ["low_stock", "تنبيهات انخفاض مخزون الأعلاف"],
  ["subscription", "تنبيهات انتهاء الاشتراك"],
  ["payments", "تنبيهات قبول/رفض الدفع"],
  ["orders", "تنبيهات تحديثات الطلبات"],
];
export default function Notifications() {
  const { theme } = useTheme();
  const [items, setItems] = useState<any[]>([]);
  const [push, setPush] = useState(true);
  const [kinds, setKinds] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [msg, setMsg] = useState(""); const [ok, setOk] = useState("");
  const load = useCallback(async () => {
    if (!isSupabaseConfigured) { setLoading(false); return; }
    setLoading(true);
    try {
      const [list, prefs] = await Promise.all([
        notificationRepository.list(), notificationRepository.preferences()]);
      setItems(list);
      if (prefs) { setPush(prefs.push_enabled); setKinds(prefs.kinds ?? {}); }
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "تعذّر تحميل الإشعارات. سجّل الدخول أولاً.");
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const savePrefs = async (nextPush: boolean, nextKinds: Record<string, boolean>) => {
    setPush(nextPush); setKinds(nextKinds); setMsg("");
    try {
      await notificationRepository.savePreferences(nextPush, nextKinds);
      setOk("حُفظت تفضيلات الإشعارات.");
    } catch (e) { setMsg(e instanceof Error ? e.message : "تعذّر حفظ التفضيلات"); }
  };
  const unread = items.filter((n) => !n.read_at).length;
  return (
    <Screen title="الإشعارات"
      subtitle={unread ? `${unread} إشعار غير مقروء` : "اللقاحات والولادات والمخزون والاشتراكات والطلبات"}>
      <ConfigBanner />
      {loading ? <LoadingState /> : null}
      {msg ? <ErrorState message={msg} /> : null}
      <SuccessCard message={ok} />
      {!loading && items.length === 0
        ? <EmptyState title="لا توجد إشعارات" body="ستصلك هنا تنبيهات المواعيد وانخفاض المخزون وحالة الدفع والطلبات." />
        : null}
      {items.map((n) => (
        <GlassCard key={n.id}>
          <Text style={{ color: theme.text,
            fontFamily: n.read_at ? fonts.arabic : fonts.arabicBold }}>{n.title_ar}</Text>
          {n.body_ar ? <BodyText>{n.body_ar}</BodyText> : null}
          <BodyText>{String(n.created_at).slice(0, 10)}</BodyText>
          {!n.read_at ? (
            <PrimaryButton label="تحديد كمقروء" onPress={async () => {
              try { await notificationRepository.markRead(n.id); load(); }
              catch (e) { setMsg(e instanceof Error ? e.message : "تعذّر التحديث"); }
            }} />) : null}
        </GlassCard>
      ))}
      <SectionTitle>تفضيلات الإشعارات</SectionTitle>
      <GlassCard>
        <ToggleRow label="الإشعارات الفورية (Push)" value={push}
          onChange={(v) => savePrefs(v, kinds)} />
        {KIND_TOGGLES.map(([key, label]) => (
          <ToggleRow key={key} label={label} value={kinds[key] !== false}
            onChange={(v) => savePrefs(push, { ...kinds, [key]: v })} />
        ))}
      </GlassCard>
      <BodyText>تُحفظ التفضيلات في حسابك وتُستخدم عند إرسال التنبيهات.</BodyText>
      <SectionTitle>الإشعارات الفورية والتذكيرات</SectionTitle>
      <PrimaryButton label="تفعيل الإشعارات الفورية على هذا الجهاز" onPress={async () => {
        setMsg(""); setOk("");
        const result = await registerPushToken();
        if (result.ok) setOk(result.message); else setMsg(result.message);
      }} />
      <PrimaryButton label="جدولة تذكيرات اللقاحات والولادات المتوقعة" onPress={async () => {
        setMsg(""); setOk("");
        try {
          const farms = await farmRepository.myFarms();
          if (!farms.length) { setMsg("أنشئ مزرعة أولاً لجدولة تذكيراتها."); return; }
          const farmId = farms[0].id;
          const [vaccinations, breeding] = await Promise.all([
            healthRepository.vaccinations(farmId), breedingRepository.list(farmId)]);
          const items = [
            ...vaccinations.filter((v: any) => v.next_due_on).map((v: any) => ({
              id: `vacc-${v.id}`, title: "لقاح مستحق",
              body: `الجرعة القادمة من ${v.vaccine_name} بتاريخ ${v.next_due_on}`,
              date: v.next_due_on,
            })),
            ...breeding.filter((b: any) => b.expected_calving_on).map((b: any) => ({
              id: `calving-${b.id}`, title: "ولادة متوقعة",
              body: `ولادة متوقعة بتاريخ ${b.expected_calving_on}`,
              date: b.expected_calving_on,
            })),
          ];
          const count = await scheduleFarmReminders(items);
          setOk(count
            ? `جُدول ${count} تذكيراً محلياً (قبل الموعد بيوم وفي يومه).`
            : "لا مواعيد قادمة لجدولة تذكيرات لها.");
        } catch (e) {
          setMsg(e instanceof Error ? e.message : "تعذّرت جدولة التذكيرات");
        }
      }} />
      <BodyText>
        التذكيرات المحلية تعمل على جهازك من مواعيد مزرعتك الحقيقية. الإرسال عن بُعد
        من الخادم يحتاج ربط مشروع EAS وبيانات اعتماد الإشعارات.
      </BodyText>
    </Screen>
  );
}
