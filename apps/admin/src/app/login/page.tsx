"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  return (
    <main style={{ maxWidth: 420, margin: "10vh auto", padding: 20 }}>
      <div className="card">
        <h1>COWLY</h1>
        <p>تسجيل دخول إدارة المنصة</p>
        {!configured ? <p>لم يتم ربط Supabase بعد. أضف متغيرات البيئة ثم أعد التشغيل (docs/SETUP.md).</p> : null}
        <form onSubmit={async (e) => {
          e.preventDefault(); setError("");
          const supabase = createBrowserClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
          const { error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) setError(error.message);
          else { router.push("/admin"); router.refresh(); }
        }}>
          <input type="email" required placeholder="البريد الإلكتروني"
            value={email} onChange={(e) => setEmail(e.target.value)} />
          <input type="password" required placeholder="كلمة المرور"
            value={password} onChange={(e) => setPassword(e.target.value)} />
          {error ? <p style={{ color: "#B3261E" }}>{error}</p> : null}
          <button type="submit" disabled={!configured}>دخول</button>
        </form>
      </div>
    </main>
  );
}
