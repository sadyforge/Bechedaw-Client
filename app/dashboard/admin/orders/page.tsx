import DashboardSubpage from "../../../../components/dashboard-subpage";
import AdminOrdersPanel from "../../../../components/admin-orders-panel";

export default function AdminOrdersPage() {
  return (
    <DashboardSubpage
      title="Manage orders"
      eyebrow="Admin area"
      role="Administrator"
      links={[
        { label: "Overview", href: "/dashboard/admin" },
        { label: "Transactions", href: "/dashboard/admin/transactions" },
        { label: "Reviews", href: "/dashboard/admin/reviews" }
      ]}
    >
      <AdminOrdersPanel />
    </DashboardSubpage>
  );
}
