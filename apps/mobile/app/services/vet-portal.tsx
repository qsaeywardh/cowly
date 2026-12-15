import React, { useCallback, useEffect, useState } from "react";
import { Text } from "react-native";
import { ConfigBanner, EmptyState, ErrorState, GlassCard, LoadingState,
  PrimaryButton, Screen } from "../../src/components/ui";
import { BodyText, Choice, Field, SectionTitle, SuccessCard,
  ToggleRow, cowLabel, todayIso } from "../../src/components/forms";
import { useTheme, fonts } from "../../src/theme";
import { linkRepository, profileRepository, vetRepository }
  from "../../src/lib/repositories";
import { useProfile } from "../../src/lib/useProfile";
import { isSupabaseConfigured } from "../../src/lib/supabase";

const LINK_AR: Record<string, string> = {
  pending: "بانتظار موافقة المزرعة", approved: "معتمد",
  rejected: "مرفوض", revoked: "منتهٍ",
};
export default function VetPortal() {
  const { theme } = useTheme();
  const { profile, role } = useProfile();
  const [links, setLinks] = useState<any[]>([]);
  const [farms, setFarms] = useState<any[]>([]);
  const [visits, setVisits] = useState<any[]>([]);
  const [selectedFarm, setSelectedFarm] = useState("");
  const [cows, setCows] = useState<any[]>([]);
  const [health, setHealth] = useState<any[]>([]);
  const [vaccinations, setVaccinations] = useState<any[]>([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [msg, setMsg] = useState(""); const [ok, setOk] = useState("");
  // profile form
  const [fullName, setFullName] = useState(""); const [credentials, setCredentials] = useState("");
  const [license, setLicense] = useState(""); const [specialization, setSpecialization] = useState("");
  const [phone, setPhone] = useState(""); const [city, setCity] = useState("");
  const [bio, setBio] = useState(""); const [visible, setVisible] = useState(false);
  // visit form
  const [visitFarm, setVisitFarm] = useState(""); const [visitDate, setVisitDate] = useState(todayIso());
  const [visitReason, setVisitReason] = useState("");
  const [report, setReport] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    if (!isSupabaseConfigured) { setLoading(false); return; }
    setLoading(true);
    try {
      const [l, f, v] = await Promise.all([
        linkRepository.myVetLinks().catch(() => []),
        linkRepository.discoverableFarms().catch(() => []),
        vetRepository.myVisits().catch(() => []),
      ]);
      setLinks(l); setFarms(f); setVisits(v);
    } catch (e) { setMsg(e instanceof Error ? e.message : "تعذّر التحميل"); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name ?? ""); setCredentials(profile.credentials ?? "");
    setLicense(profile.license_number ?? ""); setSpecialization(profile.specialization ?? "");
    setPhone(profile.phone ?? ""); setCity(profile.city ?? "");
    setBio(profile.bio ?? ""); setVisible(Boolean(profile.is_directory_visible));
  }, [profile]);
  const approved = links.filter((l) => l.status === "approved");
  const openFarm = async (farmId: string) => {
    setSelectedFarm(farmId); setMsg("");
    try {
      const [c, h, v] = await Promise.all([
        vetRepository.cows(farmId), vetRepository.health(farmId),
        vetRepository.vaccinations(farmId)]);
      setCows(c); setHealth(h); setVaccinations(v);
    } catch (e) { setMsg(e instanceof Error ? e.message : "تعذّر فتح سجلات المزرعة"); }
  };
  const fail = (e: unknown) => setMsg(e instanceof Error ? e.message : "تعذّر الحفظ");

  return (
    <Screen title="بوابة الطبيب البيطري"
      subtitle="تعاون مع المزارع بموافقتها، واطّلع على السجلات المصرح بها فقط">
      <ConfigBanner />
      {loading ? <LoadingState /> : null}
      {msg ? <ErrorState message={msg} /> : null}
      <SuccessCard message={ok} />
      {profile && role !== "veterinarian" && role !== "platform_admin" ? (
        <EmptyState title="هذه البوابة للأطباء البيطريين"
          body="حسابك الحالي ليس حساب طبيب بيطري، لذلك لن تظهر هنا طلبات تعاون أو سجلات مزارع." />
      ) : null}

      <SectionTitle>ملفي المهني</SectionTitle>
      <GlassCard>
        <Field label="الاسم الكامل" value={fullName} onChangeText={setFullName} />
        <Field label="المؤهلات العلمية" value={credentials} onChangeText={setCredentials}
          placeholder="مثال: بكالوريوس طب بيطري" />
        <Field label="رقم الترخيص المهني" value={license} onChangeText={setLicense} />
        <Field label="التخصص" value={specialization} onChangeText={setSpecialization}
          placeholder="مثال: صحة الأبقار الحلوب" />
        <Field label="الهاتف" value={phone} onChangeText={setPhone} />
        <Field label="المدينة" value={city} onChangeText={setCity} />
        <Field label="نبذة" value={bio} onChangeText={setBio} multiline />
        <ToggleRow label="إظهار ملفي في دليل الأطباء للمزارع" value={visible}
          onChange={setVisible} />
      </GlassCard>
      <PrimaryButton label="حفظ الملف المهني" onPress={async () => {
        setMsg(""); setOk("");
        try {
          await profileRepository.updateMine({
            full_name: fullName.trim() || null, credentials: credentials.trim() || null,
            license_number: license.trim() || null,
            specialization: specialization.trim() || null,
            phone: phone.trim() || null, city: city.trim() || null,
            bio: bio.trim() || null, is_directory_visible: visible,
          });
          setOk("حُفظ ملفك المهني.");
        } catch (e) { fail(e); }
      }} />

      <SectionTitle>طلبات التعاون مع المزارع</SectionTitle>
      {links.length === 0
        ? <EmptyState title="لا طلبات بعد"
            body="اطلب التعاون مع مزرعة قابلة للاكتشاف أدناه؛ لا تصل إلى أي سجل قبل موافقة مالكها." />
        : null}
      {links.map((l) => (
        <GlassCard key={l.id}>
          <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>
            {l.farms?.name ?? "مزرعة"}</Text>
          <BodyText>{`${LINK_AR[l.status] ?? l.status}${
            l.farms?.city ? ` · ${l.farms.city}` : ""}`}</BodyText>
          {l.status === "approved" ? (
            <PrimaryButton label="عرض سجلات المزرعة المصرح بها"
              onPress={() => openFarm(l.farm_id)} />
          ) : null}
        </GlassCard>
      ))}

      <SectionTitle>مزارع تقبل طلبات التعاون</SectionTitle>
      {farms.filter((f) => !links.some((l) => l.farm_id === f.id)).length === 0
        ? <EmptyState title="لا مزارع قابلة للاكتشاف حالياً"
            body="تظهر هنا المزارع التي فعّل مالكها خيار قبول طلبات التعاون." />
        : null}
      {farms.filter((f) => !links.some((l) => l.farm_id === f.id)).map((f) => (
        <GlassCard key={f.id}>
          <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>{f.name}</Text>
          <BodyText>{[f.city, f.country].filter(Boolean).join(" · ") || "—"}</BodyText>
          <PrimaryButton label="طلب تعاون" onPress={async () => {
            setMsg(""); setOk("");
            try {
              await linkRepository.requestVetLink(f.id);
              setOk(`أُرسل طلب التعاون إلى ${f.name} وبانتظار موافقة مالكها.`);
              load();
            } catch (e) { fail(e); }
          }} />
        </GlassCard>
      ))}

      {selectedFarm ? (<>
        <SectionTitle>سجلات المزرعة المعتمدة</SectionTitle>
        <BodyText>{`الأبقار: ${cows.length} · سجلات صحية: ${health.length} · لقاحات: ${vaccinations.length}`}</BodyText>
        {cows.map((c: any) => (
          <GlassCard key={c.id}>
            <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>
              {c.name || `بقرة ${c.tag_number}`}</Text>
            <BodyText>{`${c.breed ?? "دون سلالة"} · الحالة: ${c.status}`}</BodyText>
          </GlassCard>
        ))}
        <SectionTitle>أحدث السجلات الصحية</SectionTitle>
        {health.slice(0, 20).map((h: any) => (
          <GlassCard key={h.id}>
            <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>{h.title}</Text>
            <BodyText>{`${cowLabel(cows, h.cow_id)} · ${h.recorded_on}${
              h.follow_up_on ? ` · متابعة: ${h.follow_up_on}` : ""}`}</BodyText>
            {h.description ? <BodyText>{h.description}</BodyText> : null}
          </GlassCard>
        ))}
        <SectionTitle>اللقاحات والمواعيد القادمة</SectionTitle>
        {vaccinations.slice(0, 20).map((v: any) => (
          <GlassCard key={v.id}>
            <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>{v.vaccine_name}</Text>
            <BodyText>{`${cowLabel(cows, v.cow_id)} · أُعطي: ${v.administered_on}${
              v.next_due_on ? ` · الجرعة القادمة: ${v.next_due_on}` : ""}`}</BodyText>
          </GlassCard>
        ))}
      </>) : null}

      <SectionTitle>زياراتي البيطرية</SectionTitle>
      {approved.length > 0 ? (
        <GlassCard>
          <Choice label="المزرعة" value={visitFarm || approved[0].farm_id}
            onChange={setVisitFarm}
            options={approved.map((l: any): [string, string] =>
              [l.farm_id, l.farms?.name ?? "مزرعة"])} />
          <Field label="تاريخ الزيارة (YYYY-MM-DD)" value={visitDate}
            onChangeText={setVisitDate} />
          <Field label="سبب الزيارة" value={visitReason} onChangeText={setVisitReason} />
        </GlassCard>
      ) : null}
      {approved.length > 0 ? (
        <PrimaryButton label="جدولة زيارة" onPress={async () => {
          setMsg(""); setOk("");
          try {
            await vetRepository.addVisit({
              farm_id: visitFarm || approved[0].farm_id,
              veterinarian_id: profile.id,
              scheduled_at: new Date(`${visitDate}T09:00:00`).toISOString(),
              reason: visitReason.trim() || null, status: "scheduled",
            });
            setOk("جُدولت الزيارة."); setVisitReason(""); load();
          } catch (e) { fail(e); }
        }} />
      ) : null}
      {visits.length === 0
        ? <EmptyState title="لا زيارات مجدولة" body="ستظهر هنا زياراتك للمزارع المعتمدة." />
        : null}
      {visits.map((v: any) => (
        <GlassCard key={v.id}>
          <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>
            {v.farms?.name ?? "مزرعة"} · {String(v.scheduled_at).slice(0, 10)}</Text>
          <BodyText>{`${v.reason ?? "زيارة بيطرية"} · الحالة: ${
            v.status === "scheduled" ? "مجدولة" : v.status === "completed" ? "مكتملة" : "ملغاة"}`}</BodyText>
          {v.report ? <BodyText>{`التقرير: ${v.report}`}</BodyText> : null}
          {v.status === "scheduled" ? (<>
            <Field label="تقرير الزيارة" value={report[v.id] ?? ""} multiline
              onChangeText={(t) => setReport((p) => ({ ...p, [v.id]: t }))} />
            <PrimaryButton label="إتمام الزيارة وحفظ التقرير" onPress={async () => {
              setMsg(""); setOk("");
              try {
                await vetRepository.completeVisit(v.id, report[v.id]?.trim() || undefined);
                setOk("أُتمت الزيارة وحُفظ تقريرها."); load();
              } catch (e) { fail(e); }
            }} />
            <PrimaryButton label="إلغاء الزيارة" onPress={async () => {
              try { await vetRepository.cancelVisit(v.id); load(); }
              catch (e) { fail(e); }
            }} />
          </>) : null}
        </GlassCard>
      ))}
      <BodyText>COWLY يسجّل ما يقرره الطبيب البيطري ولا يشخّص أو يصف علاجاً بنفسه.</BodyText>
    </Screen>
  );
}
