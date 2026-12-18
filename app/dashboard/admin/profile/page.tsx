import DashboardSubpage from "../../../../components/dashboard-subpage";
import ProfileSettingsForm from "../../../../components/profile-settings-form";

export default function AdminProfilePage() {
  return (
    <DashboardSubpage
      title="Profile settings"
      eyebrow="Admin area"
      role="Administrator"
      links={[
        { label: "Overview", href: "/dashboard/admin" },
        { label: "Manage users", href: "/dashboard/admin/users" },
        { label: "Manage listings", href: "/dashboard/admin/listings" }
      ]}
    >
      <p className="eyebrow">Personal information</p>
      <h2>Manage your profile</h2>
      <ProfileSettingsForm />
    </DashboardSubpage>
  );
}
