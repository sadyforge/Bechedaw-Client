import DashboardShell from "../../../../components/dashboard-shell";
import { WishlistPanel } from "../../../../components/role-dashboard-client";

export default function WishlistPage() {
  return (
    <DashboardShell
      title="My wishlist"
      eyebrow="Buyer area"
      role="Buyer"
      links={[
        { label: "My Orders", href: "/dashboard/user?section=orders" },
        { label: "My Reviews", href: "/dashboard/user?section=reviews" },
        { label: "Profile", href: "/dashboard/user?section=profile" }
      ]}
    >
      <WishlistPanel />
    </DashboardShell>
  );
}
