import React from "react";
import { router } from "expo-router";
import { ConfigBanner, PrimaryButton, Screen } from "../../src/components/ui";
const SERVICES: [string, string][] = [
  ["الرعاية البيطرية", "/services/health"],
  ["التلقيح والولادة", "/services/breeding"],
  ["الأعلاف والمخزون", "/services/feed"],
  ["الإدارة المالية", "/services/finance"],
  ["Cow AI — المساعد الذكي", "/services/cow-ai"],
  ["الإشعارات", "/services/notifications"],
  ["الاشتراكات وشام كاش", "/subscriptions"],
  ["صفحة المؤسس أحمد الحرك", "/founder"],
];
export default function More() {
  return (
    <Screen title="المزيد" subtitle="جميع خدمات COWLY">
      <ConfigBanner />
      {SERVICES.map(([label, href]) => (
        <PrimaryButton key={href} label={label} onPress={() => router.push(href as never)} />
      ))}
    </Screen>
  );
}
