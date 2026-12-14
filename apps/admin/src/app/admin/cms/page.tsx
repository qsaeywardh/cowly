import { AdminTable } from "@/components/AdminTable";
export default function Page() {
  return <AdminTable title="صفحات المحتوى" table="cms_pages"
    columns={["slug", "title_ar", "is_published", "sort_order"]} />;
}
