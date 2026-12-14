import React from "react";
import { ServiceScreen } from "../../src/components/ServiceScreen";
export default function Page() {
  return <ServiceScreen title="الإدارة المالية" subtitle="الإيرادات والمصروفات والفواتير والأرباح والخسائر"
    emptyTitle="لا توجد عمليات مالية بعد" emptyBody="سجّل الإيرادات والمصروفات لحساب تكلفة إنتاج الحليب وتقارير الأرباح والخسائر." />;
}
