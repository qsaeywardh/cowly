import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
function pageRow(formData: FormData) {
  return {
    slug: String(formData.get("slug") || "").trim().toLowerCase(),
    title_ar: String(formData.get("title_ar") || "").trim(),
    body_ar: String(formData.get("body_ar") || "") || null,
    is_published: formData.get("is_published") === "on",
    sort_order: Number(formData.get("sort_order") || 0) || 0,
  };
}
async function createPage(formData: FormData) {
  "use server";
  const supabase = await createClient(); if (!supabase) return;
  const row = pageRow(formData);
  if (!row.slug || !row.title_ar) return;
  await supabase.from("cms_pages").insert(row);
  revalidatePath("/admin/cms");
}
async function updatePage(formData: FormData) {
  "use server";
  const supabase = await createClient(); if (!supabase) return;
  const row = pageRow(formData);
  if (!row.slug || !row.title_ar) return;
  await supabase.from("cms_pages").update(row).eq("id", String(formData.get("id")));
  revalidatePath("/admin/cms");
}
async function deletePage(formData: FormData) {
  "use server";
  const supabase = await createClient(); if (!supabase) return;
  await supabase.from("cms_pages").delete().eq("id", String(formData.get("id")));
  revalidatePath("/admin/cms");
}
function PageFields({ page }: { page?: any }) {
  return (
    <>
      <input name="slug" placeholder="المعرّف slug (مثال: about)" required
        defaultValue={page?.slug ?? ""} />
      <input name="title_ar" placeholder="العنوان بالعربية" required
        defaultValue={page?.title_ar ?? ""} />
      <textarea name="body_ar" placeholder="نص الصفحة" rows={5}
        defaultValue={page?.body_ar ?? ""} />
      <input name="sort_order" type="number" placeholder="ترتيب العرض"
        defaultValue={page?.sort_order ?? 0} />
      <label><input type="checkbox" name="is_published"
        defaultChecked={Boolean(page?.is_published)} style={{ width: "auto" }} /> منشورة</label>
    </>
  );
}
export default async function Cms() {
  const supabase = await createClient();
  const { data: pages, error } = supabase
    ? await supabase.from("cms_pages").select("*").order("sort_order")
    : { data: null, error: null };
  return (
    <>
      <h1>المحتوى CMS — الصفحات</h1>
      <div className="card">
        <h2>صفحة جديدة</h2>
        <form action={createPage}>
          <PageFields />
          <div style={{ marginTop: 12 }}><button type="submit">إنشاء</button></div>
        </form>
      </div>
      <div className="card">
        <h2>الصفحات الحالية</h2>
        {error ? <p style={{ color: "#B3261E" }}>{error.message}</p> : null}
        {!pages?.length ? <p>لا توجد صفحات بعد.</p> : null}
        {(pages ?? []).map((page: any) => (
          <div key={page.id} style={{ borderBottom: "1px solid rgba(18,61,45,0.12)",
            padding: "16px 0" }}>
            <form action={updatePage}>
              <input type="hidden" name="id" value={page.id} />
              <PageFields page={page} />
              <div style={{ marginTop: 12 }}><button type="submit">حفظ التعديلات</button></div>
            </form>
            <form action={deletePage} style={{ marginTop: 8 }}>
              <input type="hidden" name="id" value={page.id} />
              <button type="submit" className="danger">حذف الصفحة</button>
            </form>
          </div>
        ))}
      </div>
    </>
  );
}
