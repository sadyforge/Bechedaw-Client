import DashboardShell from "../../../../components/dashboard-shell";
import { WishlistPanel } from "../../../../components/role-dashboard-client";

export default function SellerWishlistPage() {
  return (
    <DashboardShell
      title="My wishlist"
      eyebrow="Seller area"
      role="Seller"
      links={[
        { label: "My Listings", href: "/dashboard/seller?section=listings" },
        { label: "Create Listing", href: "/dashboard/seller?section=create" },
        { label: "My Sales", href: "/dashboard/seller?section=sales" },
        { label: "My Purchases", href: "/dashboard/seller?section=purchases" },
        { label: "Profile", href: "/dashboard/seller?section=profile" }
      ]}
    >
      <WishlistPanel />
    </DashboardShell>
  );
}
