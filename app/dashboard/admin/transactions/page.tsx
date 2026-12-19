import DashboardSubpage from "../../../../components/dashboard-subpage";
import AdminTransactionsPanel from "../../../../components/admin-transactions-panel";

export default function AdminTransactionsPage() {
  return (
    <DashboardSubpage
      title="Manage transactions"
      eyebrow="Admin area"
      role="Administrator"
      links={[
        { label: "Overview", href: "/dashboard/admin" },
        { label: "Orders", href: "/dashboard/admin/orders" },
        { label: "Users", href: "/dashboard/admin/users" }
      ]}
    >
      <AdminTransactionsPanel />
    </DashboardSubpage>
  );
}
