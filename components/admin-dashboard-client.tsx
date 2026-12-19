"use client";

import { useEffect, useState } from "react";
import { useDashboardAccess } from "./use-dashboard-access";
import { showToast } from "./toast";

type Section = "overview" | "users" | "sellers" | "listings" | "categories" | "orders" | "transactions" | "reviews";
const authBaseUrl = process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "http://localhost:5000/api/auth";
const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000/api/v1";
const navigation: Array<{ id: Section; label: string; icon: string }> = [
  { id: "overview", label: "Overview", icon: "O" },
  { id: "users", label: "Users", icon: "U" },
  { id: "sellers", label: "Sellers", icon: "S" },
  { id: "listings", label: "Listings", icon: "L" },
  { id: "categories", label: "Categories", icon: "C" },
  { id: "orders", label: "Orders", icon: "R" },
  { id: "transactions", label: "Transactions", icon: "T" },
  { id: "reviews", label: "Reviews", icon: "V" }
];

type Account = { name?: string; email?: string; image?: string | null };
type Overview = { admin?: { totalUsers: number; totalSellers: number; totalListings: number; totalOrders: number; totalRevenueMinor: number } };

export default function AdminDashboardClient() {
  const { checking } = useDashboardAccess();
  const [section, setSection] = useState<Section>("overview");
  const [account, setAccount] = useState<Account>({});
  const [overview, setOverview] = useState<Overview>({});

  useEffect(() => {
    fetch(`${authBaseUrl}/get-session`, { credentials: "include", cache: "no-store" }).then((r) => r.json()).then((body) => setAccount(body.user ?? {})).catch(() => undefined);
    fetch(`${apiBaseUrl}/dashboard/overview`, { credentials: "include", cache: "no-store" }).then((r) => r.ok ? r.json() : null).then((body) => setOverview(body?.data ?? {})).catch(() => undefined);
  }, []);

  if (checking) return <main className="stateMessage pageShell">Checking dashboard access...</main>;
  const admin = overview.admin;
  const title = navigation.find((item) => item.id === section)?.label ?? "Overview";
  const go = (next: Section) => setSection(next);

  return (
    <main className="adminAppShell">
      <aside className="adminSidebar">
        <a className="brand" href="/">Bechedaw<span>.com</span></a>
        <div className="adminProfile">
          {account.image ? <img src={account.image} alt="" /> : <span>{(account.name ?? "A").slice(0, 1).toUpperCase()}</span>}
          <div><strong>{account.name ?? "Administrator"}</strong><small>{account.email ?? "Admin account"}</small></div>
        </div>
        <p className="dashboardRole">Admin workspace</p>
        <nav className="adminNav">
          {navigation.map((item) => (
            <button key={item.id} className={section === item.id ? "active" : ""} type="button" onClick={() => go(item.id)}>
              <span>{item.icon}</span>{item.label}
            </button>
          ))}
        </nav>
        <a className="adminBackLink" href="/">Back to marketplace</a>
      </aside>
      <section className="adminMain">
        <header className="adminTopbar">
          <div><p className="eyebrow">Platform control</p><h1>{title}</h1></div>
          <span className="adminLiveBadge">Admin access</span>
        </header>
        {section === "overview" && <OverviewPanel admin={admin} onNavigate={go} />}
        {section === "users" && <ManagementPanel title="Manage users" description="Search accounts, review roles and apply account actions." columns={["User", "Role", "Status", "Actions"]} />}
        {section === "sellers" && <SellerApprovalPanel />}
        {section === "listings" && <ListingModerationPanel />}
        {section === "categories" && <ManagementPanel title="Manage categories" description="Create, edit, activate or deactivate marketplace categories." columns={["Category", "Description", "Active", "Actions"]} />}
        {section === "orders" && <ManagementPanel title="Manage orders" description="Search orders, inspect fulfillment and handle refund requests." columns={["Order / user", "Payment", "Order status", "Actions"]} />}
        {section === "transactions" && <ManagementPanel title="Manage transactions" description="Monitor payment transactions and platform revenue." columns={["Transaction", "Order", "Amount", "Status"]} />}
        {section === "reviews" && <ManagementPanel title="Manage reviews" description="Moderate abusive or fraudulent buyer reviews." columns={["Reviewer / listing", "Rating", "Comment", "Actions"]} />}
      </section>
    </main>
  );
}

function OverviewPanel({ admin, onNavigate }: { admin?: Overview["admin"]; onNavigate: (section: Section) => void }) {
  return (
    <>
      <div className="adminStatGrid">
        <AdminStat label="Total users" value={admin?.totalUsers ?? "-"} />
        <AdminStat label="Total sellers" value={admin?.totalSellers ?? "-"} />
        <AdminStat label="Total listings" value={admin?.totalListings ?? "-"} />
        <AdminStat label="Total orders" value={admin?.totalOrders ?? "-"} />
        <AdminStat label="Total revenue" value={admin ? `BDT ${(admin.totalRevenueMinor / 100).toLocaleString()}` : "BDT -"} />
      </div>
      <section className="adminWelcome">
        <p className="eyebrow">Marketplace overview</p>
        <h2>Keep Bechedaw trustworthy and organized.</h2>
        <p>Use the sidebar to manage every platform area. The main panel changes here without leaving the admin dashboard.</p>
      </section>
      <div className="adminQuickGrid">
        <button type="button" onClick={() => onNavigate("users")}><strong>Review users</strong><span>Accounts, roles and restrictions</span></button>
        <button type="button" onClick={() => onNavigate("sellers")}><strong>Review sellers</strong><span>Applications and approvals</span></button>
        <button type="button" onClick={() => onNavigate("listings")}><strong>Moderate listings</strong><span>Approve and publish inventory</span></button>
      </div>
    </>
  );
}

function AdminStat({ label, value }: { label: string; value: string | number }) {
  return <article className="adminStat"><span>{label}</span><strong>{value}</strong><small>Live platform metric</small></article>;
}

function ManagementPanel({ title, description, columns }: { title: string; description: string; columns: string[] }) {
  return (
    <section className="adminManagement">
      <div className="adminPanelHeading">
        <div><p className="eyebrow">Administration</p><h2>{title}</h2><p>{description}</p></div>
        <button className="button" type="button">Add / review</button>
      </div>
      <div className="adminToolbar">
        <input placeholder={`Search ${title.toLowerCase()}`} />
        <select><option>All statuses</option><option>Pending</option><option>Approved</option><option>Rejected</option></select>
      </div>
      <div className="adminDataTable">
        <div className="adminTableHead">{columns.map((column) => <span key={column}>{column}</span>)}</div>
        <div className="adminEmpty"><strong>No records loaded yet</strong><p>Backend records and role-protected actions will appear in this workspace.</p></div>
      </div>
    </section>
  );
}

function SellerApprovalPanel() {
  const [applications, setApplications] = useState<Array<{ _id: string; businessName: string; businessDescription: string; userId: string; status: string }>>([]);
  const [message, setMessage] = useState("");
  const load = async () => {
    try {
      const response = await fetch(`${apiBaseUrl}/admin/seller-applications?status=pending`, { credentials: "include" });
      const body = await response.json();
      setApplications(body.data ?? []);
    } catch {
      setMessage("Could not load seller applications");
    }
  };
  useEffect(() => { void load(); }, []);
  async function review(id: string, decision: "approve" | "reject") {
    const response = await fetch(`${apiBaseUrl}/admin/seller-applications/${id}/${decision}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "include", body: "{}" });
    const body = await response.json();
    setMessage(body.message);
    if (response.ok) void load();
  }
  return (
    <section className="adminManagement">
      <div className="adminPanelHeading"><div><p className="eyebrow">Seller moderation</p><h2>Pending seller applications</h2><p>Review business details and approve or reject seller access.</p></div><span className="adminLiveBadge">{applications.length} pending</span></div>
      <div className="sellerApprovalList">
        {applications.length === 0 ? <div className="adminEmpty"><strong>No pending applications</strong><p>New seller registrations will appear here.</p></div> : applications.map((application) => (
          <article className="sellerApprovalCard" key={application._id}>
            <div><strong>{application.businessName}</strong><small>User ID: {application.userId}</small><p>{application.businessDescription}</p></div>
            <div className="sellerApprovalActions">
              <button className="button" type="button" onClick={() => review(application._id, "approve")}>Approve</button>
              <button className="outlineButton" type="button" onClick={() => review(application._id, "reject")}>Reject</button>
            </div>
          </article>
        ))}
      </div>
      {message && <p className="successMessage">{message}</p>}
    </section>
  );
}

function ListingModerationPanel() {
  const [listings, setListings] = useState<Array<{ _id: string; title: string; sellerId: string; status: string; priceMinor: number; currency?: string; location?: string; rejectionReason?: string | null }>>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${apiBaseUrl}/admin/listings`, { credentials: "include", cache: "no-store" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Could not load listings");
      setListings(body.data ?? []);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load listings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  async function review(id: string, decision: "approve" | "reject") {
    // Rejection reason is optional; the backend stores null when none is given.
    const response = await fetch(`${apiBaseUrl}/listings/${id}/${decision}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: "{}"
    });
    const body = await response.json() as { message?: string };
    const feedback = body.message || (response.ok ? "Listing updated" : "Could not update listing");
    setMessage(feedback);
    showToast(feedback);
    if (response.ok) void load();
  }

  const pending = listings.filter((listing) => listing.status === "pending");
  const recent = listings.filter((listing) => listing.status !== "pending").slice(0, 8);

  return (
    <section className="adminManagement">
      <div className="adminPanelHeading">
        <div><p className="eyebrow">Listing moderation</p><h2>Listings</h2><p>Approve pending listings before they become visible on the public marketplace.</p></div>
        <span className="adminLiveBadge">{pending.length} pending</span>
      </div>
      {loading && <div className="adminEmpty"><strong>Loading listings...</strong></div>}
      <div className="sellerApprovalList">
        {!loading && pending.length === 0 ? <div className="adminEmpty"><strong>No pending listings</strong><p>Approved seller submissions will appear here for review.</p></div> : pending.map((listing) => (
          <article className="sellerApprovalCard" key={listing._id}>
            <div>
              <strong>{listing.title}</strong>
              <small>Seller: {listing.sellerId} · {(listing.priceMinor / 100).toLocaleString()} {listing.currency ?? "BDT"}{listing.location ? ` · ${listing.location}` : ""}</small>
              <p>Status: {listing.status}</p>
            </div>
            <div className="sellerApprovalActions">
              <button className="button" type="button" onClick={() => review(listing._id, "approve")}>Approve</button>
              <button className="outlineButton" type="button" onClick={() => review(listing._id, "reject")}>Reject</button>
            </div>
          </article>
        ))}
      </div>
      {recent.length > 0 && (
        <div className="adminDataTable" style={{ marginTop: 16 }}>
          <div className="adminTableHead"><span>Listing</span><span>Status</span><span>Seller</span><span>Price</span></div>
          {recent.map((listing) => (
            <div className="adminTableHead" key={listing._id}>
              <span>{listing.title}</span><span>{listing.status}</span><span>{listing.sellerId}</span><span>{(listing.priceMinor / 100).toLocaleString()} {listing.currency ?? "BDT"}</span>
            </div>
          ))}
        </div>
      )}
      {message && <p className="successMessage">{message}</p>}
    </section>
  );
}
