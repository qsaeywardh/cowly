import Link from "next/link";
import { requirePlatformAdmin } from "@/lib/supabase/server";
const NAV: [string, string][] = [
  ["/admin", "لوحة التحكم"], ["/admin/users", "المستخدمون"],
  ["/admin/farms", "المزارع"], ["/admin/products", "المنتجات"],
  ["/admin/subscriptions", "الباقات والاشتراكات"],
  ["/admin/payments", "مدفوعات شام كاش"], ["/admin/cms", "المحتوى CMS"], ["/admin/media", "الوسائط"],
  ["/admin/founder", "صفحة المؤسس"],
  ["/admin/feature-flags", "المزايا Feature Flags"],
];
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const gate = await requirePlatformAdmin();
  if (gate.state !== "ok") {
    return (
      <main style={{ maxWidth: 560, margin: "10vh auto", padding: 20 }}>
        <div className="card">
          <h1>COWLY Admin</h1>
          {gate.state === "not_configured" ? (
            <p>لم يتم ربط مشروع Supabase بعد، لذلك لوحة الإدارة مقفلة.
               أضف NEXT_PUBLIC_SUPABASE_URL وNEXT_PUBLIC_SUPABASE_ANON_KEY
               وطبّق migrations ثم عيّن حسابك platform_admin (انظر docs/SETUP.md).</p>
          ) : gate.state === "signed_out" ? (
            <p>سجّل الدخول أولاً: <Link href="/login">صفحة الدخول</Link></p>
          ) : (
            <p>حسابك ({gate.email}) لا يملك صلاحية مدير المنصة.
               تُمنح هذه الصلاحية من قاعدة البيانات فقط.</p>
          )}
        </div>
      </main>
    );
  }
  return (
    <div className="shell">
      <aside className="sidebar">
        <h1>COWLY</h1>
        <p>The Operating System for Cattle Farming</p>
        <nav>{NAV.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}</nav>
        <p style={{ marginTop: 24 }}>{gate.email}</p>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
