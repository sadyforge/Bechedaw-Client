"use client";

import { useEffect, useRef, useState } from "react";
import NotificationBell from "./notification-bell";
import { showToast } from "./toast";

const authBaseUrl = process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "http://localhost:5000/api/auth";

type SessionUser = { name?: string; email?: string; image?: string | null; role?: "admin" | "user" | "seller"; sellerStatus?: string };
type SessionResponse = { user?: SessionUser | null } | null;

export default function SiteNav() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuButton = useRef<HTMLButtonElement>(null);
  const mobileMenu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(`${authBaseUrl}/get-session`, { credentials: "include", cache: "no-store" })
      .then((response) => response.ok ? response.json() as Promise<SessionResponse> : null)
      .then((body) => setUser(body?.user ?? null))
      .catch(() => setUser(null));
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const firstLink = mobileMenu.current?.querySelector<HTMLElement>("a, summary");
    firstLink?.focus();
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
        mobileMenuButton.current?.focus();
      }
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [mobileMenuOpen]);

  async function logout() {
    setMobileMenuOpen(false);
    await fetch(`${authBaseUrl}/sign-out`, { method: "POST", credentials: "include" });
    setUser(null);
    showToast("You have been logged out");
    window.setTimeout(() => window.location.assign("/"), 700);
  }

  const approvedSeller = user?.role === "seller" && user.sellerStatus === "approved";
  const sellerLabel = user?.sellerStatus === "rejected" ? "Seller application rejected" : user?.sellerStatus === "pending" ? "Seller application pending" : user?.role;
  const dashboardHref = user?.role === "admin" ? "/dashboard/admin" : approvedSeller ? "/dashboard/seller" : user?.sellerStatus === "pending" ? "/dashboard/seller/pending" : "/dashboard/user";
  const profileHref = user?.role === "admin" ? "/dashboard/admin/profile" : approvedSeller ? "/dashboard/seller?section=profile" : "/dashboard/user?section=profile";
  // Approved sellers keep buyer capabilities but use their own purchases panel.
  const ordersHref = approvedSeller ? "/dashboard/seller?section=purchases" : "/dashboard/user?section=orders";
  const wishlistHref = approvedSeller ? "/dashboard/seller/wishlist" : "/dashboard/user/wishlist";
  const listingsHref = "/dashboard/seller?section=listings";
  const initials = (user?.name ?? user?.email ?? "U").slice(0, 1).toUpperCase();
  const closeMobileMenu = () => setMobileMenuOpen(false);
  const renderUserMenu = () => <div className="userMenu">
    <details><summary><span className="avatar">{user?.image ? <img src={user.image} alt="" /> : initials}</span><span className="userLabel">{user?.name ?? user?.email}<small>{sellerLabel}</small></span></summary>
      <div className="userDropdown"><div className="dropdownHeader"><strong>{user?.name ?? "Welcome back"}</strong><span>{user?.email}</span></div><a href={dashboardHref} onClick={closeMobileMenu}>Dashboard</a>{approvedSeller && <a href={listingsHref} onClick={closeMobileMenu}>My Listings</a>}{user?.role !== "admin" && <a href={ordersHref} onClick={closeMobileMenu}>My Orders</a>}{user?.role !== "admin" && <a href={wishlistHref} onClick={closeMobileMenu}>My Wishlist</a>}<a href={profileHref} onClick={closeMobileMenu}>Profile Settings</a><button type="button" onClick={logout}>Log out <span>↗</span></button></div>
    </details>
  </div>;
  const renderAccountActions = () => user
    ? renderUserMenu()
    : <div className="navActions"><a className="textButton" href="/login" onClick={closeMobileMenu}>Log in</a><a className="button" href="/register" onClick={closeMobileMenu}>Start selling</a></div>;

  const renderSearchForm = () => <form className="navSearch" action="/browse" method="get" role="search">
    <span className="navSearchIcon" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="7" /><path d="m20 20-3.2-3.2" />
      </svg>
    </span>
    <input aria-label="Search products" name="search" placeholder="Search products..." type="search" />
  </form>;

  return <>
    <nav className="nav">
      <a className="brand" href="/">Bechedaw<span>.com</span></a>
      <div className="navLinks"><a href="/browse">Browse Listings</a><a href="/categories">Categories</a><a href="/assistant">AI Assistant</a><a href="/about">About us</a><a href="/contact">Contact</a></div>
      <div className="navRight">
        {renderSearchForm()}
        {user && <NotificationBell />}
        <div className="desktopAccountActions">{renderAccountActions()}</div>
      </div>
      <button
        ref={mobileMenuButton}
        aria-controls="mobile-primary-navigation"
        aria-expanded={mobileMenuOpen}
        aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
        className="mobileMenuButton"
        onClick={() => setMobileMenuOpen((open) => !open)}
        type="button"
      >
        <span aria-hidden="true">{mobileMenuOpen ? "×" : "☰"}</span>
      </button>
    </nav>
    <div className="mobileMenu" hidden={!mobileMenuOpen} id="mobile-primary-navigation" ref={mobileMenu}>
      <nav aria-label="Mobile navigation" className="mobileMenuLinks">
        <a href="/browse" onClick={closeMobileMenu}>Browse Listings</a>
        <a href="/categories" onClick={closeMobileMenu}>Categories</a>
        <a href="/assistant" onClick={closeMobileMenu}>AI Assistant</a>
        <a href="/about" onClick={closeMobileMenu}>About us</a>
        <a href="/contact" onClick={closeMobileMenu}>Contact</a>
      </nav>
      <div className="mobileMenuSearch">{renderSearchForm()}</div>
      <div className="mobileMenuAccount">{user && <NotificationBell />}{renderAccountActions()}</div>
    </div>
  </>;
}
