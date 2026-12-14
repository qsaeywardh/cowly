import { AdminTable } from "@/components/AdminTable";
export default function Page() {
  return <AdminTable title="المزارع" table="farms"
    columns={["name", "country", "city", "created_at"]} />;
}
