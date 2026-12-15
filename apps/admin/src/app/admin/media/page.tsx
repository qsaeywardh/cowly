import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
async function uploadMedia(formData: FormData) {
  "use server";
  const supabase = await createClient(); if (!supabase) return;
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return;
  const kind = file.type.startsWith("video/") ? "video" : "image";
  const ext = (file.name.split(".").pop() || "bin").toLowerCase()
    .replace(/[^a-z0-9]/g, "") || "bin";
  const path = `cms/${Date.now()}.${ext}`;
  // media bucket writes are platform_admin-only (storage policy).
  const { error } = await supabase.storage.from("media")
    .upload(path, file, { contentType: file.type || undefined });
  if (error) return;
  const { data: { user } } = await supabase.auth.getUser();
  await supabase.from("media_assets").insert({
    storage_path: path, kind,
    title_ar: String(formData.get("title_ar") || "") || null,
    is_published: formData.get("is_published") === "on",
    sort_order: Number(formData.get("sort_order") || 0) || 0,
    uploaded_by: user?.id ?? null,
  });
  revalidatePath("/admin/media");
}
async function updateMedia(formData: FormData) {
  "use server";
  const supabase = await createClient(); if (!supabase) return;
  await supabase.from("media_assets").update({
    title_ar: String(formData.get("title_ar") || "") || null,
    is_published: formData.get("is_published") === "on",
    sort_order: Number(formData.get("sort_order") || 0) || 0,
  }).eq("id", String(formData.get("id")));
  revalidatePath("/admin/media");
}
async function deleteMedia(formData: FormData) {
  "use server";
  const supabase = await createClient(); if (!supabase) return;
  const path = String(formData.get("storage_path"));
  await supabase.from("media_assets").delete().eq("id", String(formData.get("id")));
  if (path) await supabase.storage.from("media").remove([path]);
  revalidatePath("/admin/media");
}
export default async function Media() {
  const supabase = await createClient();
  const { data: assets, error } = supabase
    ? await supabase.from("media_assets").select("*").order("sort_order")
    : { data: null, error: null };
  const url = (path: string) => supabase?.storage
    .from("media").getPublicUrl(path).data.publicUrl;
  return (
    <>
      <h1>الوسائط — صور وفيديو المحتوى</h1>
      <div className="card">
        <h2>رفع ملف جديد</h2>
        <form action={uploadMedia}>
          <input name="file" type="file" accept="image/*,video/*" required />
          <input name="title_ar" placeholder="عنوان الوسيط بالعربية" />
          <input name="sort_order" type="number" placeholder="ترتيب العرض" defaultValue={0} />
          <label><input type="checkbox" name="is_published"
            style={{ width: "auto" }} /> منشور</label>
          <div style={{ marginTop: 12 }}><button type="submit">رفع</button></div>
        </form>
      </div>
      <div className="card">
        <h2>الوسائط الحالية</h2>
        {error ? <p style={{ color: "#B3261E" }}>{error.message}</p> : null}
        {!assets?.length ? <p>لا توجد وسائط بعد.</p> : null}
        {(assets ?? []).map((a: any) => (
          <div key={a.id} style={{ display: "flex", gap: 16,
            borderBottom: "1px solid rgba(18,61,45,0.12)", padding: "16px 0" }}>
            {a.kind === "image" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={url(a.storage_path)} alt={a.title_ar ?? ""}
                style={{ width: 120, height: 90, objectFit: "cover", borderRadius: 12 }} />
            ) : (
              <video src={url(a.storage_path)} controls
                style={{ width: 160, borderRadius: 12 }} />
            )}
            <div style={{ flex: 1 }}>
              <form action={updateMedia}>
                <input type="hidden" name="id" value={a.id} />
                <input name="title_ar" placeholder="العنوان" defaultValue={a.title_ar ?? ""} />
                <input name="sort_order" type="number" defaultValue={a.sort_order ?? 0} />
                <label><input type="checkbox" name="is_published"
                  defaultChecked={Boolean(a.is_published)} style={{ width: "auto" }} /> منشور</label>
                <div style={{ marginTop: 8 }}><button type="submit">حفظ</button></div>
              </form>
              <form action={deleteMedia} style={{ marginTop: 8 }}>
                <input type="hidden" name="id" value={a.id} />
                <input type="hidden" name="storage_path" value={a.storage_path} />
                <button type="submit" className="danger">حذف</button>
              </form>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
