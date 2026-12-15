import React from "react";
import { router } from "expo-router";
import { ConfigBanner, EmptyState, PrimaryButton, Screen } from "../../src/components/ui";
import { SectionTitle } from "../../src/components/forms";
import { useProfile, ROLE_AR } from "../../src/lib/useProfile";

const FARM_SERVICES: [string, string][] = [
  ["الرعاية البيطرية", "/services/health"],
  ["التلقيح والولادة", "/services/breeding"],
  ["الأعلاف والمخزون", "/services/feed"],
  ["الإدارة المالية", "/services/finance"],
  ["طلبات تعاون الأطباء وشركات الألبان", "/services/link-requests"],
  ["التقارير والتصدير", "/services/reports"],
  ["Cow AI — المساعد الذكي", "/services/cow-ai"],
];
const COMMON: [string, string][] = [
  ["طلبات البيع الواردة", "/services/seller-orders"],
  ["الإشعارات", "/services/notifications"],
  ["الاشتراكات وشام كاش", "/subscriptions"],
  ["صفحة المؤسس أحمد الحرك", "/founder"],
];
export default function More() {
  const { profile, role } = useProfile();
  const isFarm = ["farmer", "farm_owner", "agri_manager"].includes(role) || !role;
  return (
    <Screen title="المزيد"
      subtitle={profile ? `خدمات حسابك: ${ROLE_AR[role] ?? role}` : "جميع خدمات COWLY"}>
      <ConfigBanner />
      {role === "veterinarian" ? (<>
        <SectionTitle>بوابة الطبيب البيطري</SectionTitle>
        <PrimaryButton label="ملفي المهني والمزارع والزيارات"
          onPress={() => router.push("/services/vet-portal" as never)} />
      </>) : null}
      {role === "dairy_company" ? (<>
        <SectionTitle>بوابة شركة الألبان</SectionTitle>
        <PrimaryButton label="المزارع والتسليمات والفواتير"
          onPress={() => router.push("/services/dairy-portal" as never)} />
      </>) : null}
      {role === "supplier" ? (<>
        <SectionTitle>بوابة المورّد</SectionTitle>
        <PrimaryButton label="منتجاتي في السوق"
          onPress={() => router.push("/(tabs)/market")} />
        <PrimaryButton label="طلبات البيع الواردة"
          onPress={() => router.push("/services/seller-orders" as never)} />
      </>) : null}
      {role === "platform_admin" ? (
        <EmptyState title="مدير المنصة"
          body="إدارة المنصة تتم من لوحة الإدارة على الويب (/admin) بعد تسجيل الدخول بحساب المدير؛ لا تُدار الصلاحيات أو المدفوعات من تطبيق الهاتف." />
      ) : null}
      {isFarm ? (<>
        <SectionTitle>خدمات المزرعة</SectionTitle>
        {FARM_SERVICES.map(([label, href]) => (
          <PrimaryButton key={href} label={label}
            onPress={() => router.push(href as never)} />
        ))}
      </>) : null}
      <SectionTitle>عام</SectionTitle>
      {COMMON.filter(([label]) =>
        !(role === "supplier" && label === "طلبات البيع الواردة")).map(([label, href]) => (
        <PrimaryButton key={href} label={label}
          onPress={() => router.push(href as never)} />
      ))}
    </Screen>
  );
}
