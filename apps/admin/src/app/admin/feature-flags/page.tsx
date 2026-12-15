import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
const PLANS = ["free", "starter", "pro", "enterprise"] as const;
async function updateFlag(formData: FormData) {
  "use server";
  const supabase = await createClient(); if (!supabase) return;
  const enabledForPlans = PLANS.filter((p) => formData.get(`plan_${p}`) === "on");
  await supabase.from("feature_flags").update({
    is_enabled: formData.get("is_enabled") === "on",
    enabled_for_plans: enabledForPlans,
  }).eq("key", String(formData.get("key")));
  revalidatePath("/admin/feature-flags");
}
export default async function FeatureFlags() {
  const supabase = await createClient();
  const { data: flags, error } = supabase
    ? await supabase.from("feature_flags").select("*").order("key")
    : { data: null, error: null };
  return (
    <>
      <h1>المزايا Feature Flags</h1>
      <div className="card">
        <p>فعّل أو عطّل كل ميزة وحدّد الباقات التي تشملها.</p>
        {error ? <p style={{ color: "#B3261E" }}>{error.message}</p> : null}
        {!flags?.length ? <p>لا توجد مزايا بعد — طبّق seed migration أولاً.</p> : null}
        {(flags ?? []).map((f: any) => (
          <form key={f.key} action={updateFlag}
            style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap",
              borderBottom: "1px solid rgba(18,61,45,0.12)", padding: "12px 0" }}>
            <input type="hidden" name="key" value={f.key} />
            <div style={{ flex: 1, minWidth: 200 }}>
              <strong>{f.key}</strong>
              {f.description_ar ? <div>{f.description_ar}</div> : null}
            </div>
            <label><input type="checkbox" name="is_enabled"
              defaultChecked={Boolean(f.is_enabled)} style={{ width: "auto" }} /> مفعّلة</label>
            {PLANS.map((p) => (
              <label key={p}><input type="checkbox" name={`plan_${p}`}
                defaultChecked={(f.enabled_for_plans ?? []).includes(p)}
                style={{ width: "auto" }} /> {p.toUpperCase()}</label>
            ))}
            <button type="submit">حفظ</button>
          </form>
        ))}
      </div>
    </>
  );
}
