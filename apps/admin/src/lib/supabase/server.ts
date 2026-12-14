import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
export const isConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
/** Server client bound to the visitor's session cookies. Anon key only;
 *  authorization is enforced by RLS + the platform_admin role check. */
export async function createClient() {
  if (!isConfigured) return null;
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (list: { name: string; value: string; options: CookieOptions }[]) => {
          try { list.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)); } catch { /* read-only context */ }
        },
      } });
}
export type AdminGate =
  | { state: "not_configured" }
  | { state: "signed_out" }
  | { state: "forbidden"; email: string }
  | { state: "ok"; email: string };
/** The single gate for every /admin page. No bypass, no demo mode. */
export async function requirePlatformAdmin(): Promise<AdminGate> {
  const supabase = await createClient();
  if (!supabase) return { state: "not_configured" };
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { state: "signed_out" };
  const { data: profile } = await supabase.from("profiles")
    .select("role, is_active").eq("id", user.id).single();
  if (!profile || profile.role !== "platform_admin" || !profile.is_active)
    return { state: "forbidden", email: user.email ?? "" };
  return { state: "ok", email: user.email ?? "" };
}
