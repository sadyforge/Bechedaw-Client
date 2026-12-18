import DashboardSubpage from "../../../../components/dashboard-subpage";
import ProfileSettingsForm from "../../../../components/profile-settings-form";

export default function SellerProfilePage() { return <DashboardSubpage title="Seller profile" eyebrow="Seller area" role="Approved seller" links={[{label:"Overview",href:"/dashboard/seller"},{label:"My Listings",href:"/dashboard/seller?section=listings"},{label:"My Sales",href:"/dashboard/seller?section=sales"}]}><p className="eyebrow">Personal information</p><h2>Manage your profile</h2><ProfileSettingsForm seller /></DashboardSubpage>; }
