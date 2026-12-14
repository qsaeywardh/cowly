import { useCallback, useEffect, useState } from "react";
import { isSupabaseConfigured } from "./supabase";
import { farmRepository } from "./repositories";
export interface FarmDataState<T> {
  loading: boolean; error: string; farmId: string | null; data: T | null;
  reload: () => void;
}
/** Loads the user's first farm, then farm-scoped data. Honest states only. */
export function useFarmData<T>(loader: (farmId: string) => Promise<T>): FarmDataState<T> {
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState("");
  const [farmId, setFarmId] = useState<string | null>(null);
  const [data, setData] = useState<T | null>(null);
  const load = useCallback(async () => {
    if (!isSupabaseConfigured) { setLoading(false); return; }
    setLoading(true); setError("");
    try {
      const farms = await farmRepository.myFarms();
      if (!farms.length) { setFarmId(null); setData(null); return; }
      setFarmId(farms[0].id);
      setData(await loader(farms[0].id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "حدث خطأ أثناء تحميل البيانات");
    } finally { setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { load(); }, [load]);
  return { loading, error, farmId, data, reload: load };
}
