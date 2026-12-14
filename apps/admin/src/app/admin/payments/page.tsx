import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
async function review(formData: FormData) {
  "use server";
  const supabase = await createClient();
  if (!supabase) return;
  // Atomic server-side decision: activates subscription + audit + notification.
  // The admin must verify the Sham Cash transfer OUTSIDE the app first.
  await supabase.rpc("review_payment_request", {
    p_payment_id: String(formData.get("id")),
    p_approve: formData.get("decision") === "approve",
    p_notes: String(formData.get("notes") || "") || null,
  });
  revalidatePath("/admin/payments");
}
async function updateShamSettings(formData: FormData) {
  "use server";
  const supabase = await createClient();
  if (!supabase) return;
  const row = {
    qr_image_url: String(formData.get("qr_image_url") || "") || null,
    beneficiary_name: String(formData.get("beneficiary_name") || "") || null,
    instructions_ar: String(formData.get("instructions_ar") || "") || null,
    is_active: true,
  };
  const { data: existing } = await supabase.from("sham_cash_settings")
    .select("id").eq("is_active", true).maybeSingle();
  if (existing) await supabase.from("sham_cash_settings").update(row).eq("id", existing.id);
  else await supabase.from("sham_cash_settings").insert(row);
  revalidatePath("/admin/payments");
}
export default async function Payments() {
  const supabase = await createClient();
  const { data: payments } = supabase
    ? await supabase.from("payment_requests")
        .select("*, plans(name_ar)").order("created_at", { ascending: false }).limit(100)
    : { data: null };
  const { data: settings } = supabase
    ? await supabase.from("sham_cash_settings").select("*").eq("is_active", true).maybeSingle()
    : { data: null };
  return (
    <>
      <h1>مدفوعات شام كاش</h1>
      <div className="card">
        <h2>إعدادات شام كاش</h2>
        <p>ارفع صورة QR الرسمية إلى Storage ثم ضع رابطها هنا مع اسم المستفيد والتعليمات.
           لا يظهر للمستخدم أي QR قبل إعدادك له.</p>
        <form action={updateShamSettings}>
          <input name="qr_image_url" placeholder="رابط صورة QR الرسمية"
            defaultValue={settings?.qr_image_url ?? ""} />
          <input name="beneficiary_name" placeholder="اسم المستفيد"
            defaultValue={settings?.beneficiary_name ?? ""} />
          <textarea name="instructions_ar" placeholder="تعليمات التحويل"
            defaultValue={settings?.instructions_ar ?? ""} />
          <button type="submit">حفظ الإعدادات</button>
        </form>
      </div>
      <div className="card">
        <h2>طلبات الدفع</h2>
        <p>تحقق من وصول التحويل فعلياً خارج التطبيق قبل القبول. القبول يفعّل الاشتراك فوراً.</p>
        {!payments?.length ? <p>لا توجد طلبات دفع بعد.</p> : (
          <table>
            <thead><tr><th>الباقة</th><th>المبلغ</th><th>المحوِّل</th>
              <th>رقم العملية</th><th>الحالة</th><th>القرار</th></tr></thead>
            <tbody>
              {payments.map((p: any) => (
                <tr key={p.id}>
                  <td>{p.plans?.name_ar ?? "—"}</td>
                  <td>{p.amount} {p.currency}</td>
                  <td>{p.sender_name}</td><td>{p.transaction_ref}</td>
                  <td>{p.status}</td>
                  <td>{p.status === "pending" ? (
                    <form action={review} style={{ display: "flex", gap: 8 }}>
                      <input type="hidden" name="id" value={p.id} />
                      <input name="notes" placeholder="ملاحظات / سبب الرفض" />
                      <button name="decision" value="approve" type="submit">قبول</button>
                      <button name="decision" value="reject" type="submit" className="danger">رفض</button>
                    </form>) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
