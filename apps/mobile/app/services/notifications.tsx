import React from "react";
import { ServiceScreen } from "../../src/components/ServiceScreen";
export default function Page() {
  return <ServiceScreen title="الإشعارات" subtitle="اللقاحات والولادات والمخزون والاشتراكات والطلبات"
    emptyTitle="لا توجد إشعارات" emptyBody="ستصلك هنا تنبيهات المواعيد وانخفاض المخزون وحالة الدفع والطلبات." />;
}
