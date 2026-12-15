import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
const STATUSES: [string, string][] = [
  ["pending_review", "بانتظار المراجعة"], ["published", "منشور"],
  ["suspended", "موقوف"], ["archived", "مؤرشف"], ["draft", "مسودة"],
];
async function setStatus(formData: FormData) {
  "use server";
  const supabase = await createClient(); if (!supabase) return;
  const status = String(formData.get("status"));
  if (!STATUSES.some(([v]) => v === status)) return;
  await supabase.from("market_products").update({ status })
    .eq("id", String(formData.get("id")));
  revalidatePath("/admin/products");
}
export default async function Products() {
  const supabase = await createClient();
  const { data: products, error } = supabase
    ? await supabase.from("market_products").select("*")
        .order("created_at", { ascending: false }).limit(100)
    : { data: null, error: null };
  const imgUrl = (path: string) => supabase?.storage
    .from("product-images").getPublicUrl(path).data.publicUrl;
  return (
    <>
      <h1>منتجات السوق — المراجعة والنشر</h1>
      <div className="card">
        <p>منتجات البائعين تصل «بانتظار المراجعة» ولا تظهر في السوق حتى تنشرها هنا.</p>
        {error ? <p style={{ color: "#B3261E" }}>{error.message}</p> : null}
        {!products?.length ? <p>لا توجد منتجات بعد.</p> : null}
        {(products ?? []).map((p: any) => (
          <form key={p.id} action={setStatus}
            style={{ display: "flex", gap: 12, alignItems: "center",
              borderBottom: "1px solid rgba(18,61,45,0.12)", padding: "12px 0" }}>
            <input type="hidden" name="id" value={p.id} />
            {(p.image_paths ?? [])[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imgUrl(p.image_paths[0])} alt={p.name}
                style={{ width: 64, height: 64, objectFit: "cover", borderRadius: 12 }} />
            ) : null}
            <div style={{ flex: 1 }}>
              <strong>{p.name}</strong>
              <div>{p.category} · {p.price} {p.currency} · المتوفر: {p.stock}
                {p.country ? ` · ${p.country}` : ""} · صور: {(p.image_paths ?? []).length}</div>
              {p.description ? <div>{p.description}</div> : null}
            </div>
            <select name="status" defaultValue={p.status} style={{ width: 170, marginBottom: 0 }}>
              {STATUSES.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
            </select>
            <button type="submit">حفظ</button>
          </form>
        ))}
      </div>
    </>
  );
}
