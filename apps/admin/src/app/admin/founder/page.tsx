import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
async function saveFounder(formData: FormData) {
  "use server";
  const supabase = await createClient();
  if (!supabase) return;
  const row = {
    full_name: "أحمد الحرك", title_en: "Founder of COWLY",
    photo_url: String(formData.get("photo_url") || "") || null,
    bio_ar: String(formData.get("bio_ar") || "") || null,
    vision_ar: String(formData.get("vision_ar") || "") || null,
    mission_ar: String(formData.get("mission_ar") || "") || null,
    story_ar: String(formData.get("story_ar") || "") || null,
    achievements_ar: String(formData.get("achievements_ar") || "") || null,
    is_published: formData.get("is_published") === "on",
  };
  const { data: existing } = await supabase.from("founder_profile")
    .select("id").limit(1).maybeSingle();
  if (existing) await supabase.from("founder_profile").update(row).eq("id", existing.id);
  else await supabase.from("founder_profile").insert(row);
  revalidatePath("/admin/founder");
}
export default async function FounderAdmin() {
  const supabase = await createClient();
  const { data: founder } = supabase
    ? await supabase.from("founder_profile").select("*").limit(1).maybeSingle()
    : { data: null };
  return (
    <>
      <h1>صفحة المؤسس — أحمد الحرك</h1>
      <div className="card">
        <p>أدخل فقط المعلومات المقدمة من المؤسس نفسه. لا تُنشر الصفحة حتى تفعّل خيار النشر.</p>
        <form action={saveFounder}>
          <input name="photo_url" placeholder="رابط الصورة الشخصية"
            defaultValue={founder?.photo_url ?? ""} />
          <textarea name="bio_ar" placeholder="النبذة التعريفية" defaultValue={founder?.bio_ar ?? ""} />
          <textarea name="vision_ar" placeholder="الرؤية" defaultValue={founder?.vision_ar ?? ""} />
          <textarea name="mission_ar" placeholder="الرسالة" defaultValue={founder?.mission_ar ?? ""} />
          <textarea name="story_ar" placeholder="قصة تأسيس المشروع" defaultValue={founder?.story_ar ?? ""} />
          <textarea name="achievements_ar" placeholder="الإنجازات" defaultValue={founder?.achievements_ar ?? ""} />
          <label><input type="checkbox" name="is_published"
            defaultChecked={Boolean(founder?.is_published)} style={{ width: "auto" }} /> نشر الصفحة</label>
          <div style={{ marginTop: 12 }}><button type="submit">حفظ</button></div>
        </form>
      </div>
    </>
  );
}
