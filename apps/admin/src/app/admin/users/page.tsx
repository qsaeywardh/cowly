import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
const ROLES: [string, string][] = [
  ["farmer", "مربّي أبقار"], ["farm_owner", "صاحب مزرعة"],
  ["veterinarian", "طبيب بيطري"], ["dairy_company", "شركة ألبان"],
  ["supplier", "مورّد"], ["agri_manager", "مدير مؤسسة زراعية"],
  ["platform_admin", "مدير المنصة"],
];
async function updateUser(formData: FormData) {
  "use server";
  const supabase = await createClient(); if (!supabase) return;
  const role = String(formData.get("role"));
  if (!ROLES.some(([v]) => v === role)) return;
  // DB guard: only a platform_admin can change roles (RLS + trigger).
  await supabase.from("profiles").update({
    role, is_active: formData.get("is_active") === "on",
  }).eq("id", String(formData.get("id")));
  revalidatePath("/admin/users");
}
export default async function Users() {
  const supabase = await createClient();
  const { data: users, error } = supabase
    ? await supabase.from("profiles").select("*")
        .order("created_at", { ascending: false }).limit(100)
    : { data: null, error: null };
  return (
    <>
      <h1>المستخدمون — الأدوار والتفعيل</h1>
      <div className="card">
        {error ? <p style={{ color: "#B3261E" }}>{error.message}</p> : null}
        {!users?.length ? <p>لا يوجد مستخدمون بعد.</p> : null}
        {(users ?? []).map((u: any) => (
          <form key={u.id} action={updateUser}
            style={{ display: "flex", gap: 12, alignItems: "center",
              borderBottom: "1px solid rgba(18,61,45,0.12)", padding: "12px 0" }}>
            <input type="hidden" name="id" value={u.id} />
            <div style={{ flex: 1 }}>
              <strong>{u.full_name || "—"}</strong>
              <div>{String(u.created_at).slice(0, 10)}{u.phone ? ` · ${u.phone}` : ""}</div>
            </div>
            <select name="role" defaultValue={u.role} style={{ width: 190, marginBottom: 0 }}>
              {ROLES.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
            </select>
            <label><input type="checkbox" name="is_active"
              defaultChecked={Boolean(u.is_active)} style={{ width: "auto" }} /> مفعّل</label>
            <button type="submit">حفظ</button>
          </form>
        ))}
      </div>
    </>
  );
}
