import React, { useCallback, useEffect, useState } from "react";
import { Text } from "react-native";
import { ConfigBanner, EmptyState, ErrorState, GlassCard, LoadingState,
  PrimaryButton, Screen } from "../../src/components/ui";
import { BodyText, SectionTitle, SuccessCard, ToggleRow }
  from "../../src/components/forms";
import { useTheme, fonts } from "../../src/theme";
import { farmRepository, linkRepository, profileRepository }
  from "../../src/lib/repositories";
import { isSupabaseConfigured } from "../../src/lib/supabase";

const LINK_AR: Record<string, string> = {
  pending: "بانتظار قرارك", approved: "معتمد", rejected: "مرفوض", revoked: "منتهٍ",
};
export default function LinkRequests() {
  const { theme } = useTheme();
  const [farm, setFarm] = useState<any>(null);
  const [vetRequests, setVetRequests] = useState<any[]>([]);
  const [dairyRequests, setDairyRequests] = useState<any[]>([]);
  const [directory, setDirectory] = useState<any[]>([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [msg, setMsg] = useState(""); const [ok, setOk] = useState("");

  const load = useCallback(async () => {
    if (!isSupabaseConfigured) { setLoading(false); return; }
    setLoading(true);
    try {
      const farms = await farmRepository.myFarms();
      const mine = farms[0] ?? null;
      setFarm(mine);
      setDirectory(await profileRepository.directory().catch(() => []));
      if (mine) {
        const [v, d] = await Promise.all([
          linkRepository.farmVetRequests(mine.id).catch(() => []),
          linkRepository.farmDairyRequests(mine.id).catch(() => []),
        ]);
        setVetRequests(v); setDairyRequests(d);
      }
    } catch (e) { setMsg(e instanceof Error ? e.message : "تعذّر التحميل"); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const fail = (e: unknown) => setMsg(e instanceof Error ? e.message : "تعذّر الحفظ");
  const decide = async (kind: "vet" | "dairy", id: string,
    status: "approved" | "rejected" | "revoked") => {
    setMsg(""); setOk("");
    try {
      if (kind === "vet") await linkRepository.decideVetLink(id, status);
      else await linkRepository.decideDairyLink(id, status);
      setOk(status === "approved" ? "تمت الموافقة على التعاون."
        : status === "rejected" ? "تم رفض الطلب." : "أُنهي التعاون.");
      load();
    } catch (e) { fail(e); }
  };
  const requestCard = (kind: "vet" | "dairy", r: any, title: string, detail: string) => (
    <GlassCard key={r.id}>
      <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>{title}</Text>
      <BodyText>{`${LINK_AR[r.status] ?? r.status}${detail ? `\n${detail}` : ""}`}</BodyText>
      {r.status === "pending" ? (<>
        <PrimaryButton label="الموافقة على التعاون"
          onPress={() => decide(kind, r.id, "approved")} />
        <PrimaryButton label="رفض الطلب"
          onPress={() => decide(kind, r.id, "rejected")} />
      </>) : null}
      {r.status === "approved" ? (
        <PrimaryButton label="إنهاء التعاون"
          onPress={() => decide(kind, r.id, "revoked")} />
      ) : null}
    </GlassCard>
  );

  return (
    <Screen title="طلبات التعاون"
      subtitle="لا يصل أي طبيب أو شركة ألبان إلى سجلات مزرعتك قبل موافقتك">
      <ConfigBanner />
      {loading ? <LoadingState /> : null}
      {msg ? <ErrorState message={msg} /> : null}
      <SuccessCard message={ok} />
      {!loading && !farm ? (
        <EmptyState title="لا توجد مزرعة بعد"
          body="أنشئ مزرعتك أولاً لتستقبل طلبات تعاون الأطباء وشركات الألبان." />
      ) : null}
      {farm ? (
        <GlassCard>
          <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>{farm.name}</Text>
          <ToggleRow label="قبول طلبات التعاون (إظهار مزرعتي للأطباء وشركات الألبان)"
            value={Boolean(farm.is_discoverable)}
            onChange={async (v) => {
              setMsg(""); setOk("");
              try {
                await linkRepository.setFarmDiscoverable(farm.id, v);
                setFarm({ ...farm, is_discoverable: v });
                setOk(v ? "أصبحت مزرعتك قابلة لطلبات التعاون."
                  : "أُخفيت مزرعتك عن طلبات التعاون الجديدة.");
              } catch (e) { fail(e); }
            }} />
          <BodyText>الإظهار يتيح إرسال طلب فقط؛ السجلات تبقى مغلقة حتى توافق على كل طلب.</BodyText>
        </GlassCard>
      ) : null}

      <SectionTitle>طلبات الأطباء البيطريين</SectionTitle>
      {vetRequests.length === 0
        ? <EmptyState title="لا طلبات أطباء" body="ستظهر هنا طلبات تعاون الأطباء مع مزرعتك." />
        : null}
      {vetRequests.map((r) => requestCard("vet", r,
        r.profiles?.full_name ?? "طبيب بيطري",
        [r.profiles?.specialization, r.profiles?.credentials,
         r.profiles?.license_number ? `ترخيص: ${r.profiles.license_number}` : "",
         r.profiles?.phone, r.profiles?.city].filter(Boolean).join(" · ")))}

      <SectionTitle>طلبات شركات الألبان</SectionTitle>
      {dairyRequests.length === 0
        ? <EmptyState title="لا طلبات شركات" body="ستظهر هنا طلبات ارتباط شركات الألبان بمزرعتك." />
        : null}
      {dairyRequests.map((r) => requestCard("dairy", r,
        r.profiles?.organization_name ?? r.profiles?.full_name ?? "شركة ألبان",
        [r.contract_notes, r.profiles?.phone, r.profiles?.city]
          .filter(Boolean).join(" · ")))}

      <SectionTitle>دليل الأطباء والشركات والمورّدين</SectionTitle>
      {directory.length === 0
        ? <EmptyState title="الدليل فارغ حالياً"
            body="يظهر هنا من فعّل إظهار ملفه المهني من الأطباء وشركات الألبان والمورّدين." />
        : null}
      {directory.map((p) => (
        <GlassCard key={p.id}>
          <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>
            {p.organization_name ?? p.full_name ?? "—"}</Text>
          <BodyText>{[
            p.role === "veterinarian" ? "طبيب بيطري"
              : p.role === "dairy_company" ? "شركة ألبان" : "مورّد",
            p.specialization, p.credentials, p.city, p.phone, p.bio,
          ].filter(Boolean).join(" · ")}</BodyText>
        </GlassCard>
      ))}
    </Screen>
  );
}
