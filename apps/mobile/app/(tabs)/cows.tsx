import React, { useState } from "react";
import { Pressable, Text, TextInput } from "react-native";
import { router } from "expo-router";
import { ConfigBanner, EmptyState, ErrorState, GlassCard, LoadingState,
  PrimaryButton, Screen } from "../../src/components/ui";
import { useTheme, fonts } from "../../src/theme";
import { useFarmData } from "../../src/lib/useFarmData";
import { cowRepository } from "../../src/lib/repositories";
export default function Cows() {
  const { theme } = useTheme();
  const [search, setSearch] = useState("");
  const { loading, error, farmId, data } = useFarmData((id) => cowRepository.list(id));
  const cows = (data ?? []).filter((c: any) =>
    !search || String(c.tag_number).includes(search) || (c.name ?? "").includes(search));
  return (
    <Screen title="أبقاري" subtitle="ابحث برقم التعريف أو الاسم">
      <ConfigBanner />
      <TextInput placeholder="بحث…" value={search} onChangeText={setSearch}
        style={{ borderWidth: 1, borderColor: theme.border, borderRadius: 14,
          padding: 14, color: theme.text, fontFamily: fonts.arabic }} />
      <PrimaryButton label="إضافة بقرة" onPress={() => router.push("/cows/new")} />
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} /> : null}
      {!loading && farmId && cows.length === 0 ? (
        <EmptyState title="لا توجد أبقار مطابقة" body="أضف أول بقرة أو غيّر كلمة البحث." />
      ) : null}
      {cows.map((c: any) => (
        <Pressable key={c.id} onPress={() => router.push(`/cows/${c.id}`)}>
          <GlassCard>
            <Text style={{ color: theme.text, fontFamily: fonts.arabicBold, fontSize: 17 }}>
              {c.name || `بقرة ${c.tag_number}`}</Text>
            <Text style={{ color: theme.muted, fontFamily: fonts.arabic }}>
              الرقم: {c.tag_number} · السلالة: {c.breed ?? "—"} · الحالة: {c.status}</Text>
          </GlassCard>
        </Pressable>
      ))}
    </Screen>
  );
}
