import { AdminTable } from "@/components/AdminTable";
export default function Page() {
  return <AdminTable title="المزايا" table="feature_flags"
    columns={["key", "description_ar", "is_enabled"]} />;
}
