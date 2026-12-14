import React, { useEffect, useState } from "react";
import { Image, Text, TextInput } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { ConfigBanner, EmptyState, ErrorState, GlassCard, LoadingState,
  PrimaryButton, Screen } from "../src/components/ui";
import { useTheme, fonts } from "../src/theme";
import { billingRepository } from "../src/lib/repositories";
import { isSupabaseConfigured, requireSupabase } from "../src/lib/supabase";
/**
 * Manual Sham Cash flow: choose plan -> see official QR + instructions ->
 * transfer outside the app -> upload proof + sender + transaction ref ->
 * request stays Pending until a platform admin verifies and approves.
 * There is NO automatic verification of money arrival.
 */
export default function Subscriptions() {
  const { theme } = useTheme();
  const [plans, setPlans] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [sender, setSender] = useState(""); const [ref, setRef] = useState("");
  const [proofUri, setProofUri] = useState("");
  const [error, setError] = useState(""); const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(isSupabaseConfigured);
  useEffect(() => {
    if (!isSupabaseConfigured) { setLoading(false); return; }
    Promise.all([billingRepository.plans(), billingRepository.shamCashSettings(),
      billingRepository.myPayments().catch(() => [])])
      .then(([p, s, mine]) => { setPlans(p); setSettings(s); setPayments(mine); })
      .catch((e) => setError(e instanceof Error ? e.message : "تعذّر تحميل الباقات"))
      .finally(() => setLoading(false));
  }, []);
  const input = { borderWidth: 1, borderColor: theme.border, borderRadius: 14,
    padding: 14, color: theme.text, fontFamily: fonts.arabic };
  return (
    <Screen title="الاشتراكات" subtitle="الدفع اليدوي عبر شام كاش بمراجعة الإدارة">
      <ConfigBanner />
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} /> : null}
      {!loading && isSupabaseConfigured && plans.length === 0 ? (
        <EmptyState title="الباقات غير منشورة بعد"
          body="ستنشر إدارة المنصة الباقات وأسعارها من لوحة التحكم." />
      ) : null}
      {plans.map((p) => (
        <GlassCard key={p.id}>
          <Text style={{ color: theme.text, fontFamily: fonts.arabicBold, fontSize: 18 }}>
            {p.name_ar} · {String(p.code).toUpperCase()}</Text>
          <Text style={{ color: theme.muted, fontFamily: fonts.arabic }}>
            {p.description_ar ?? ""}
          </Text>
          <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>
            {p.price_configured ? `${p.price} ${p.currency}` : "السعر يُحدَّد من إدارة المنصة"}</Text>
          <PrimaryButton label="اختيار هذه الباقة" onPress={() => setSelected(p)} />
        </GlassCard>
      ))}
      {selected ? (
        <GlassCard>
          <Text style={{ color: theme.text, fontFamily: fonts.arabicBold, fontSize: 17 }}>
            الدفع عبر شام كاش — {selected.name_ar}</Text>
          {settings?.qr_image_url ? (
            <Image source={{ uri: settings.qr_image_url }}
              style={{ width: 220, height: 220, alignSelf: "center" }} resizeMode="contain" />
          ) : (
            <Text style={{ color: theme.muted, fontFamily: fonts.arabic }}>
              لم ترفع الإدارة صورة QR الرسمية بعد؛ لا تحوّل أي مبلغ قبل ظهورها هنا.</Text>
          )}
          {settings?.beneficiary_name ? (
            <Text style={{ color: theme.text, fontFamily: fonts.arabic }}>
              المستفيد: {settings.beneficiary_name}</Text>) : null}
          {settings?.instructions_ar ? (
            <Text style={{ color: theme.muted, fontFamily: fonts.arabic, lineHeight: 23 }}>
              {settings.instructions_ar}</Text>) : null}
          <TextInput style={input} placeholder="اسم المحوِّل" value={sender} onChangeText={setSender} />
          <TextInput style={input} placeholder="رقم العملية" value={ref} onChangeText={setRef} />
          <PrimaryButton label={proofUri ? "تم اختيار إثبات الدفع ✓" : "رفع إثبات الدفع"}
            onPress={async () => {
              const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"] });
              if (!r.canceled && r.assets[0]) setProofUri(r.assets[0].uri);
            }} />
          <PrimaryButton label="إرسال طلب الدفع" onPress={async () => {
            setError(""); setMsg("");
            if (!sender.trim() || !ref.trim() || !proofUri) {
              setError("أدخل اسم المحوِّل ورقم العملية وارفع إثبات الدفع."); return;
            }
            if (!selected.price_configured) {
              setError("سعر هذه الباقة غير مُعدّ بعد من الإدارة."); return;
            }
            try {
              const db = requireSupabase();
              const { data: { user } } = await db.auth.getUser();
              if (!user) throw new Error("سجّل الدخول أولاً.");
              const path = `${user.id}/${Date.now()}-proof.jpg`;
              const blob = await (await fetch(proofUri)).blob();
              const { error: upErr } = await db.storage.from("payment-proofs")
                .upload(path, blob, { contentType: "image/jpeg" });
              if (upErr) throw upErr;
              await billingRepository.submitShamCashPayment({
                planId: selected.id, amount: Number(selected.price),
                currency: selected.currency, senderName: sender.trim(),
                transactionRef: ref.trim(), proofPath: path,
              });
              setMsg("تم إرسال طلبك وهو الآن قيد المراجعة (Pending). سيُفعَّل الاشتراك بعد تحقق الإدارة من التحويل والموافقة.");
            } catch (e) {
              setError(e instanceof Error ? e.message : "تعذّر إرسال طلب الدفع");
            }
          }} />
        </GlassCard>
      ) : null}
      {msg ? <GlassCard><Text style={{ color: theme.text, fontFamily: fonts.arabic }}>{msg}</Text></GlassCard> : null}
      <Text style={{ color: theme.text, fontFamily: fonts.arabicBold, fontSize: 18 }}>مدفوعاتي</Text>
      {payments.length === 0 ? (
        <EmptyState title="لا توجد مدفوعات بعد" body="ستظهر هنا طلبات الدفع وحالة كل طلب." />
      ) : payments.map((p) => (
        <GlassCard key={p.id}>
          <Text style={{ color: theme.text, fontFamily: fonts.arabic }}>
            {p.plans?.name_ar ?? "باقة"} · {p.amount} {p.currency} · الحالة: {p.status}</Text>
          <Text style={{ color: theme.muted, fontFamily: fonts.arabic }}>
            {new Date(p.created_at).toLocaleDateString("ar")}
            {p.rejection_reason ? ` · سبب الرفض: ${p.rejection_reason}` : ""}</Text>
        </GlassCard>
      ))}
    </Screen>
  );
}
