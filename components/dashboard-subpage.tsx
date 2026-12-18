import DashboardShell from "./dashboard-shell";

type Props = { title: string; eyebrow: string; role: string; links: Array<{ label: string; href: string }>; children: React.ReactNode };

export default function DashboardSubpage({ title, eyebrow, role, links, children }: Props) {
  return <DashboardShell title={title} eyebrow={eyebrow} role={role} links={links}><section className="dashboardPanel">{children}</section></DashboardShell>;
}
