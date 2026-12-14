import React from "react";
import { ServiceScreen } from "../../src/components/ServiceScreen";
export default function Page() {
  return <ServiceScreen title="Cow AI" subtitle="مساعد يعتمد على بيانات مزرعتك المصرح بها فقط"
    emptyTitle="المساعد غير مفعّل بعد" emptyBody="بعد ربط الخادم وبيانات مزرعتك، يمكنك سؤاله عن الإنتاج والتكاليف والأبقار التي تحتاج متابعة. لا يقدم تشخيصاً أو وصفة بيطرية." />;
}
