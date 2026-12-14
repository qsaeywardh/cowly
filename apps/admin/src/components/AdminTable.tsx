import { createClient } from "@/lib/supabase/server";
/** Generic real-data table: queries Supabase, shows honest empty/error states. */
export async function AdminTable({ title, table, columns, orderBy = "created_at" }: {
  title: string; table: string; columns: string[]; orderBy?: string;
}) {
  const supabase = await createClient();
  if (!supabase) return <div className="card"><h2>{title}</h2><p>الخادم غير مُعدّ بعد.</p></div>;
  const { data, error } = await supabase.from(table)
    .select(columns.join(",")).order(orderBy, { ascending: false }).limit(100);
  return (
    <div className="card">
      <h2>{title}</h2>
      {error ? <p style={{ color: "#B3261E" }}>{error.message}</p>
        : !data?.length ? <p>لا توجد بيانات بعد.</p> : (
        <table>
          <thead><tr>{columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>
            {(data as unknown as Record<string, unknown>[]).map((row, i) => (
              <tr key={i}>{columns.map((c) => (
                <td key={c}>{row[c] === null || row[c] === undefined ? "—" : String(row[c])}</td>
              ))}</tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
