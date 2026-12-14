import React, { useState } from "react";
import { Text, TextInput } from "react-native";
import { ConfigBanner, ErrorState, GlassCard, PrimaryButton, Screen, StatCard } from "../../src/components/ui";
import { View } from "react-native";
import { useTheme, fonts } from "../../src/theme";
import { useFarmData } from "../../src/lib/useFarmData";
import { milkRepository } from "../../src/lib/repositories";
import { enqueueMutation, syncQueue } from "../../src/lib/offlineQueue";
import { summarizeMilk } from "@cowly/shared";
export default function Production() {
  const { theme } = useTheme();
  const { farmId, data, reload } = useFarmData((id) => milkRepository.today(id));
  const [qty, setQty] = useState(""); const [session, setSession] = useState<"morning" | "evening">("morning");
  const [msg, setMsg] = useState("");
  const summary = summarizeMilk((data ?? []).map((m: any) => ({
    farmId: farmId ?? "", cowId: m.cow_id, recordedOn: m.recorded_on,
    session: m.session, quantityLiters: Number(m.quantity_liters),
  })));
  return (
    <Screen title="الإنتاج" subtitle="تسجيل إنتاج الحليب الصباحي والمسائي">
      <ConfigBanner />
      <View style={{ flexDirection: "row", gap: 12 }}>
        <StatCard label="صباحي (لتر)" value={String(summary.morningLiters)} />
        <StatCard label="مسائي (لتر)" value={String(summary.eveningLiters)} />
      </View>
      <GlassCard>
        <Text style={{ color: theme.text, fontFamily: fonts.arabicBold }}>إنتاج إجمالي سريع</Text>
        {(["morning", "evening"] as const).map((s) => (
          <Text key={s} onPress={() => setSession(s)}
            style={{ color: session === s ? theme.primary : theme.muted,
              fontFamily: fonts.arabicBold, paddingVertical: 6 }}>
            {session === s ? "● " : "○ "}{s === "morning" ? "صباحي" : "مسائي"}
          </Text>
        ))}
        <TextInput placeholder="الكمية باللتر" keyboardType="decimal-pad"
          value={qty} onChangeText={setQty}
          style={{ borderWidth: 1, borderColor: theme.border, borderRadius: 14,
            padding: 14, color: theme.text, fontFamily: fonts.arabic }} />
      </GlassCard>
      {msg ? <ErrorState message={msg} /> : null}
      <PrimaryButton label="تسجيل الإنتاج" onPress={async () => {
        const value = Number(qty);
        if (!farmId) { setMsg("أنشئ مزرعة واربط الخادم أولاً."); return; }
        if (!Number.isFinite(value) || value < 0) { setMsg("أدخل كمية صحيحة."); return; }
        await enqueueMutation("milk_record.create", {
          farm_id: farmId, recorded_on: new Date().toISOString().slice(0, 10),
          session, quantity_liters: value,
        });
        const r = await syncQueue();
        setMsg(r.synced ? "تم التسجيل والمزامنة." : "حُفظ محلياً وسيُزامَن عند عودة الاتصال.");
        setQty(""); reload();
      }} />
    </Screen>
  );
}
