import { AdminTable } from "@/components/AdminTable";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
async function updatePlan(formData: FormData) {
  "use server";
  const supabase = await createClient();
  if (!supabase) return;
  const id = String(formData.get("id"));
  const price = Number(formData.get("price"));
  const currency = String(formData.get("currency") || "SYP");
  // RLS allows this update only for platform_admin.
  await supabase.from("plans").update({
    price, currency, price_configured: price > 0,
  }).eq("id", id);
  revalidatePath("/admin/subscriptions");
}
export default async function Subscriptions() {
  const supabase = await createClient();
  const { data: plans } = supabase
    ? await supabase.from("plans").select("*").order("sort_order") : { data: null };
  return (
    <>
      <h1>الباقات والاشتراكات</h1>
      <div className="card">
        <h2>أسعار الباقات</h2>
        <p>الأسعار غير مُعدّة افتراضياً؛ حدّدها هنا قبل فتح الدفع للمستخدمين.</p>
        {(plans ?? []).map((p: any) => (
          <form key={p.id} action={updatePlan}
            style={{ display: "flex", gap: 12, alignItems: "end", marginBottom: 12 }}>
            <input type="hidden" name="id" value={p.id} />
            <label style={{ flex: 1 }}>{p.name_ar} ({String(p.code).toUpperCase()})
              <input name="price" type="number" min="0" step="any" defaultValue={p.price} />
            </label>
            <label style={{ width: 110 }}>العملة
              <input name="currency" defaultValue={p.currency} />
            </label>
            <button type="submit">حفظ</button>
          </form>
        ))}
        {!plans?.length ? <p>لا توجد باقات بعد — طبّق seed migration أولاً.</p> : null}
      </div>
      <AdminTable title="الاشتراكات" table="subscriptions"
        columns={["status", "starts_at", "ends_at", "created_at"]} />
    </>
  );
}
