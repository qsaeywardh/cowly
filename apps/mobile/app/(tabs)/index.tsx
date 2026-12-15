import React from "react";
import { Text, View } from "react-native";
import { router } from "expo-router";
import { ConfigBanner, EmptyState, ErrorState, GlassCard, LoadingState,
  PrimaryButton, Screen, StatCard } from "../../src/components/ui";
import { useTheme, fonts } from "../../src/theme";
import { useFarmData } from "../../src/lib/useFarmData";
import { cowRepository, milkRepository } from "../../src/lib/repositories";
import { summarizeMilk } from "@cowly/shared";
import { useProfile, ROLE_AR } from "../../src/lib/useProfile";
export default function Home() {
  const { theme } = useTheme();
  const { profile, role } = useProfile();
  const { loading, error, farmId, data } = useFarmData(async (id) => {
    const [cows, milk] = await Promise.all([cowRepository.list(id), milkRepository.today(id)]);
    return { cows, milk: summarizeMilk(milk.map((m: any) => ({
      farmId: id, cowId: m.cow_id, recordedOn: m.recorded_on,
      session: m.session, quantityLiters: Number(m.quantity_liters),
    }))) };
  });
  const dash = "—";
  return (
    <Screen title="الرئيسية" subtitle={profile ? `أهلاً ${profile.full_name ?? ""} · ${ROLE_AR[role] ?? role}` : "ملخص مزرعتك اليوم"}>
      <ConfigBanner />
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} /> : null}
      {!loading && !error && !farmId ? (
        <EmptyState title="لا توجد مزرعة بعد"
          body="أنشئ مزرعتك الأولى من قسم حسابي لتبدأ بإضافة الأبقار وتسجيل الإنتاج." />
      ) : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        <StatCard label="عدد الأبقار" value={data ? String(data.cows.length) : dash} />
        <StatCard label="إنتاج الحليب اليوم (لتر)" value={data ? String(data.milk.totalLiters) : dash} />
        <StatCard label="أبقار منتجة اليوم" value={data ? String(data.milk.producingCows) : dash} />
        <StatCard label="متوسط الإنتاج لكل بقرة" value={data ? String(data.milk.averagePerCowLiters) : dash} />
      </View>
      <GlassCard>
        <Text style={{ color: theme.text, fontFamily: fonts.arabicBold, fontSize: 17 }}>اختصارات سريعة</Text>
        {role === "veterinarian" ? (
          <PrimaryButton label="بوابة الطبيب البيطري والزيارات"
            onPress={() => router.push("/services/vet-portal" as never)} />
        ) : role === "dairy_company" ? (
          <PrimaryButton label="بوابة شركة الألبان والتسليمات"
            onPress={() => router.push("/services/dairy-portal" as never)} />
        ) : role === "supplier" ? (<>
          <PrimaryButton label="منتجاتي في السوق"
            onPress={() => router.push("/(tabs)/market")} />
          <PrimaryButton label="طلبات البيع الواردة"
            onPress={() => router.push("/services/seller-orders" as never)} />
        </>) : role === "platform_admin" ? (
          <PrimaryButton label="جميع الخدمات"
            onPress={() => router.push("/(tabs)/more")} />
        ) : (<>
          <PrimaryButton label="إضافة بقرة" onPress={() => router.push("/cows/new")} />
          <PrimaryButton label="تسجيل إنتاج الحليب"
            onPress={() => router.push("/(tabs)/production")} />
          <PrimaryButton label="طلبات التعاون"
            onPress={() => router.push("/services/link-requests" as never)} />
        </>)}
        <PrimaryButton label="جميع الخدمات" onPress={() => router.push("/(tabs)/more")} />
      </GlassCard>
    </Screen>
  );
}
