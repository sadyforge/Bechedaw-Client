"use client";

import { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useDashboardAccess } from "./use-dashboard-access";
import DashboardAccessError from "./dashboard-access-error";
import NotificationBell from "./notification-bell";

type Props = { title: string; eyebrow: string; role: string; children: ReactNode; links?: Array<{ label: string; href: string }>; profileName?: string; profileEmail?: string };

export default function DashboardShell({ title, eyebrow, role, children, links = [], profileName = "Account user", profileEmail = "Signed-in account" }: Props) {
  const { checking, accessError, user: account } = useDashboardAccess();
  const pathname = usePathname();
  if (checking) return <main className="stateMessage pageShell">Checking dashboard access...</main>;
  if (accessError) return <DashboardAccessError />;
  const currentName = account?.name ?? profileName;
  const currentEmail = account?.email ?? profileEmail;
  const currentRole = account?.sellerStatus === "pending" ? "Seller application pending" : account?.role === "seller" && account.sellerStatus === "rejected" ? "Seller application rejected" : account?.role ?? role;
  const overviewHref = pathname.startsWith("/dashboard/admin") ? "/dashboard/admin"
    : pathname.startsWith("/dashboard/seller/pending") ? "/dashboard/seller/pending"
    : pathname.startsWith("/dashboard/seller") ? "/dashboard/seller"
    : "/dashboard/user";
  const visibleLinks = links.filter((link) => link.href !== overviewHref);
  return <main className="dashboardShell"><aside className="dashboardSide"><a className="brand" href="/">Bechedaw<span>.com</span></a><div className="dashboardProfile">{account?.image ? <img className="dashboardAvatarImage" src={account.image} alt="" /> : <span className="dashboardAvatar">{currentName.slice(0, 1).toUpperCase()}</span>}<div><strong>{currentName}</strong><small>{currentEmail}</small></div></div><p className="dashboardRole">{currentRole} workspace</p><nav className="dashboardNav"><a href={overviewHref}>Overview</a>{visibleLinks.map((link) => <a key={link.href} href={link.href}>{link.label}</a>)}<a href="/">Back to marketplace</a></nav></aside><section className="dashboardMain"><header className="dashboardHeader"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1></div><div className="topbarActions"><NotificationBell /><a className="outlineButton" href="/">Marketplace</a></div></header>{children}</section></main>;
}
