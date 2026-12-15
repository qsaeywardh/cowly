import { useCallback, useEffect, useState } from "react";
import { isSupabaseConfigured } from "./supabase";
import { authRepository } from "./repositories";

export const ROLE_AR: Record<string, string> = {
  farmer: "مربي أبقار", farm_owner: "مالك مزرعة", veterinarian: "طبيب بيطري",
  dairy_company: "شركة ألبان", supplier: "مورّد",
  agri_manager: "مدير مؤسسة زراعية", platform_admin: "مدير المنصة",
};

/** Current signed-in profile (role drives role-aware navigation). */
export function useProfile() {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const reload = useCallback(async () => {
    if (!isSupabaseConfigured) { setLoading(false); return; }
    try { setProfile(await authRepository.currentProfile()); }
    catch { setProfile(null); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { reload(); }, [reload]);
  return { profile, role: (profile?.role ?? "") as string, loading, reload };
}
