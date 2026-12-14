import { createClient } from "@/lib/supabase/server";
const TABLES: [string, string][] = [
  ["profiles", "المستخدمون"], ["farms", "المزارع"], ["cows", "الأبقار"],
  ["market_products", "المنتجات"], ["market_orders", "الطلبات"],
  ["subscriptions", "الاشتراكات"], ["payment_requests", "طلبات الدفع"],
];
export default async function Dashboard() {
  const supabase = await createClient();
  const counts: [string, string][] = [];
  if (supabase) {
    for (const [table, label] of TABLES) {
      const { count, error } = await supabase.from(table)
        .select("*", { count: "exact", head: true });
      counts.push([label, error ? "خطأ" : String(count ?? 0)]);
    }
    const { count } = await supabase.from("payment_requests")
      .select("*", { count: "exact", head: true }).eq("status", "pending");
    counts.push(["مدفوعات بانتظار المراجعة", String(count ?? 0)]);
  }
  return (
    <>
      <h1>لوحة التحكم</h1>
      {!supabase ? <div className="card"><p>الخادم غير مُعدّ بعد؛ لا توجد إحصائيات لعرضها.</p></div> : (
        <div className="grid">
          {counts.map(([label, value]) => (
            <div className="card" key={label}>
              <div>{label}</div><div className="stat">{value}</div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
