import { AdminTable } from "@/components/AdminTable";
export default function Page() {
  return <AdminTable title="منتجات السوق" table="market_products"
    columns={["name", "category", "price", "currency", "status", "created_at"]} />;
}
