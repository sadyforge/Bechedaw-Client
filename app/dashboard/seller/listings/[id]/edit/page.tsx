import { use } from "react";
import DashboardSubpage from "../../../../../../components/dashboard-subpage";
import ListingForm from "../../../../../../components/listing-form";

export default function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <DashboardSubpage
      title="Edit listing"
      eyebrow="Seller area"
      role="Approved seller"
      links={[{ label: "My Listings", href: "/dashboard/seller?section=listings" }, { label: "My Sales", href: "/dashboard/seller?section=sales" }, { label: "Profile", href: "/dashboard/seller?section=profile" }]}
    >
      <ListingForm listingId={id} />
    </DashboardSubpage>
  );
}
