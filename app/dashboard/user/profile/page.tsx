import DashboardSubpage from "../../../../components/dashboard-subpage";
import ProfileSettingsForm from "../../../../components/profile-settings-form";

export default function ProfilePage() { return <DashboardSubpage title="Profile settings" eyebrow="Account" role="Buyer" links={[{label:"My Orders",href:"/dashboard/user/orders"},{label:"My Reviews",href:"/dashboard/user/reviews"},{label:"Become a Seller",href:"/dashboard/user/become-seller"}]}><p className="eyebrow">Personal information</p><h2>Manage your profile</h2><ProfileSettingsForm /></DashboardSubpage>; }
