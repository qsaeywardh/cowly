import React from "react";
import { ServiceScreen } from "../../src/components/ServiceScreen";
export default function Page() {
  return <ServiceScreen title="الأعلاف والمخزون" subtitle="أنواع الأعلاف والكميات والاستهلاك وتنبيهات الانخفاض"
    emptyTitle="لا يوجد مخزون مسجل بعد" emptyBody="أضف أنواع الأعلاف وكمياتها لتتبع الاستهلاك اليومي وتنبيهات انخفاض المخزون." />;
}
