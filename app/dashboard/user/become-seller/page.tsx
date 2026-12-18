import DashboardSubpage from "../../../../components/dashboard-subpage";
import BecomeSellerForm from "../../../../components/become-seller-form";

export default function BecomeSellerPage() {
  return (
    <DashboardSubpage
      title="Become a seller"
      eyebrow="Seller application"
      role="Buyer"
      links={[{ label: "My Orders", href: "/dashboard/user?section=orders" }, { label: "My Reviews", href: "/dashboard/user?section=reviews" }, { label: "Profile", href: "/dashboard/user?section=profile" }]}
    >
      <BecomeSellerForm />
    </DashboardSubpage>
  );
}
