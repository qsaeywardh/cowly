import { AdminTable } from "@/components/AdminTable";
export default function Page() {
  return <AdminTable title="المستخدمون" table="profiles"
    columns={["full_name", "role", "is_active", "created_at"]} />;
}
