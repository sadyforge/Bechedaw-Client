"use client";

import { useEffect, useState } from "react";

const authBaseUrl = process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "http://localhost:5000/api/auth";

type SessionUser = { name?: string; email?: string; image?: string | null; role?: "admin" | "user" | "seller"; sellerStatus?: string };
type SessionResponse = { user?: SessionUser | null } | null;

export default function SiteNav() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [toast, setToast] = useState("");

  useEffect(() => {
    fetch(`${authBaseUrl}/get-session`, { credentials: "include", cache: "no-store" })
      .then((response) => response.ok ? response.json() as Promise<SessionResponse> : null)
      .then((body) => setUser(body?.user ?? null))
      .catch(() => setUser(null));

    const storedToast = window.localStorage.getItem("bechedaw-toast");
    if (storedToast) {
      setToast(storedToast);
      window.localStorage.removeItem("bechedaw-toast");
      window.setTimeout(() => setToast(""), 3500);
    }
  }, []);

  async function logout() {
    await fetch(`${authBaseUrl}/sign-out`, { method: "POST", credentials: "include" });
    setUser(null);
    setToast("You have been logged out");
    window.setTimeout(() => window.location.assign("/"), 700);
  }

  const dashboardHref = user?.role === "admin" ? "/dashboard/admin" : user?.role === "seller" && user.sellerStatus === "approved" ? "/dashboard/seller" : "/dashboard/user";
  const initials = (user?.name ?? user?.email ?? "U").slice(0, 1).toUpperCase();

  return <>
    <nav className="nav">
      <a className="brand" href="/">Bechedaw<span>.com</span></a>
      <div className="navLinks"><a href="/browse">Browse Listings</a><a href="/#how-it-works">How it works</a><a href="/#about">About us</a></div>
      {!user ? <div className="navActions"><a className="textButton" href="/login">Log in</a><a className="button" href="/register">Start selling</a></div> : <div className="userMenu">
        <details><summary><span className="avatar">{user.image ? <img src={user.image} alt="" /> : initials}</span><span className="userLabel">{user.name ?? user.email}<small>{user.role === "seller" && user.sellerStatus !== "approved" ? "Seller application pending" : user.role}</small></span></summary>
          <div className="userDropdown"><div className="dropdownHeader"><strong>{user.name ?? "Welcome back"}</strong><span>{user.email}</span></div><a href={dashboardHref}>Dashboard</a>{user.role === "seller" && user.sellerStatus === "approved" && <a href="/dashboard/seller/listings">My Listings</a>}{user.role !== "admin" && <a href="/dashboard/user/orders">My Orders</a>}<a href="/dashboard/user/profile">Profile Settings</a><button type="button" onClick={logout}>Log out <span>↗</span></button></div>
        </details>
      </div>}
    </nav>
    {toast && <div className="toast" role="status"><span className="toastIcon">✓</span><span>{toast}</span></div>}
  </>;
}
