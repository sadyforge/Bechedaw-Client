"use client";

"use client";

import { ReactNode, useEffect, useState } from "react";

const authBaseUrl = process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "http://localhost:5000/api/auth";

type Props = { title: string; eyebrow: string; role: string; children: ReactNode; links?: Array<{ label: string; href: string }>; profileName?: string; profileEmail?: string };

export default function DashboardShell({ title, eyebrow, role, children, links = [], profileName = "Account user", profileEmail = "Signed-in account" }: Props) {
  const [account, setAccount] = useState<{ name?: string; email?: string; image?: string | null; role?: string; sellerStatus?: string } | null>(null);
  useEffect(() => { fetch(`${authBaseUrl}/get-session`, { credentials: "include", cache: "no-store" }).then((response) => response.ok ? response.json() : null).then((body) => setAccount(body?.user ?? null)).catch(() => setAccount(null)); }, []);
  const currentName = account?.name ?? profileName;
  const currentEmail = account?.email ?? profileEmail;
  const currentRole = account?.role === "seller" && account.sellerStatus !== "approved" ? "Seller application pending" : account?.role ?? role;
  return <main className="dashboardShell"><aside className="dashboardSide"><a className="brand" href="/">Bechedaw<span>.com</span></a><div className="dashboardProfile">{account?.image ? <img className="dashboardAvatarImage" src={account.image} alt="" /> : <span className="dashboardAvatar">{currentName.slice(0, 1).toUpperCase()}</span>}<div><strong>{currentName}</strong><small>{currentEmail}</small></div></div><p className="dashboardRole">{currentRole} workspace</p><nav className="dashboardNav"><a href="/dashboard">Overview</a>{links.map((link) => <a key={link.href} href={link.href}>{link.label}</a>)}<a href="/">Back to marketplace</a></nav></aside><section className="dashboardMain"><header className="dashboardHeader"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1></div><a className="outlineButton" href="/">Marketplace</a></header>{children}</section></main>;
}
