"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useDashboardAccess } from "./use-dashboard-access";
import DashboardAccessError from "./dashboard-access-error";
import { showToast } from "./toast";
import ConfirmDialog from "./confirm-dialog";
import NotificationBell from "./notification-bell";
import { apiFetch, apiRequest } from "../lib/api/client";
import AdminOrdersPanel from "./admin-orders-panel";
import AdminSellersPanel from "./admin-sellers-panel";
import AdminTransactionsPanel from "./admin-transactions-panel";
import { CountDistribution, lastTwelveMonths, MonthlyRevenueChart } from "./analytics-charts";

type Section = "overview" | "users" | "sellers" | "listings" | "categories" | "orders" | "transactions" | "reviews";
const authBaseUrl = process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "http://localhost:5000/api/auth";
const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000/api/v1";
const navigation: Array<{ id: Section; label: string; icon: string }> = [
  { id: "overview", label: "Overview", icon: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z" },
  { id: "users", label: "Users", icon: "M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M20 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75" },
  { id: "sellers", label: "Sellers", icon: "M3 9 12 3l9 6 M5 10v10h14V10 M9 20v-6h6v6" },
  { id: "listings", label: "Listings", icon: "M8 4h8 M8 8h8 M8 12h8 M8 16h5 M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" },
  { id: "categories", label: "Categories", icon: "M3 3h8v8H3z M13 3h8v5h-8z M13 10h8v11h-8z M3 13h8v8H3z" },
  { id: "orders", label: "Orders", icon: "M6 3h12v18l-2-1-2 1-2-1-2 1-2-1-2 1z M9 8h6 M9 12h6 M9 16h3" },
  { id: "transactions", label: "Transactions", icon: "M3 6h18v13H3z M3 10h18 M7 15h4" },
  { id: "reviews", label: "Reviews", icon: "m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z" }
];

type Account = { name?: string; email?: string; image?: string | null };
type Overview = { admin?: { totalUsers: number; totalSellers: number; totalListings: number; totalOrders: number; totalRevenueMinor: number } };
type Category = { _id: string; name: string; description?: string | null; createdAt: string };
type DashboardAnalytics = {
  userCount: number;
  sellerCount: number;
  listingStats: Array<{ _id: string; count: number }>;
  orderStats: Array<{ _id: string; count: number }>;
  pendingApplications: number;
};
type RevenueMonth = { _id: string; amountMinor: number; orders: number };
type ListingAnalytics = {
  statuses: Array<{ _id: string; count: number }>;
  categories: Array<{ _id: string; count: number; category?: string }>;
};
type SellerApplicationAnalytics = {
  statuses: Array<{ _id: string; count: number }>;
  monthly: Array<{ _id: string; approved: number; rejected: number }>;
};

export default function AdminDashboardClient({ initialSection = "overview" }: { initialSection?: Section }) {
  const { checking, accessError } = useDashboardAccess();
  const [section, setSection] = useState<Section>(initialSection);
  const [account, setAccount] = useState<Account>({});
  const [overview, setOverview] = useState<Overview>({});

  useEffect(() => {
    fetch(`${authBaseUrl}/get-session`, { credentials: "include", cache: "no-store" }).then((r) => r.json()).then((body) => setAccount(body.user ?? {})).catch(() => undefined);
    apiFetch("/dashboard/overview", { auth: "required" }).then((r) => r.ok ? r.json() : null).then((body) => setOverview(body?.data ?? {})).catch(() => undefined);
  }, []);

  if (checking) return <main className="stateMessage pageShell">Checking dashboard access...</main>;
  if (accessError) return <DashboardAccessError />;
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
              <svg className="adminNavIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={item.icon} /></svg>{item.label}
            </button>
          ))}
        </nav>
        <a className="adminBackLink" href="/">Back to marketplace</a>
      </aside>
      <section className="adminMain">
        <header className="adminTopbar">
          <div><p className="eyebrow">Platform control</p><h1>{title}</h1></div>
          <div className="topbarActions"><NotificationBell /><span className="adminLiveBadge">Admin access</span></div>
        </header>
        {section === "overview" && <OverviewPanel admin={admin} onNavigate={go} />}
        {section === "users" && <AdminUsersPanel />}
        {section === "sellers" && <AdminSellersPanel />}
        {section === "listings" && <ListingModerationPanel />}
        {section === "categories" && <CategoryManagementPanel />}
        {section === "orders" && <AdminOrdersPanel />}
        {section === "transactions" && <AdminTransactionsPanel />}
        {section === "reviews" && <AdminReviewsPanel />}
      </section>
    </main>
  );
}

type ModeratedReview = {
  _id: string;
  reviewerId: string;
  sellerId: string;
  listingId: string;
  reviewer?: { name?: string };
  seller?: { name?: string; businessName?: string | null };
  listingName?: string;
  rating: number;
  comment: string;
  status: "visible" | "hidden";
  createdAt: string;
  orderId: string;
};

function AdminReviewsPanel() {
  const [reviews, setReviews] = useState<ModeratedReview[]>([]);
  const [totals, setTotals] = useState({ overall: 0, visible: 0, hidden: 0 });
  const [status, setStatus] = useState("");
  const [rating, setRating] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [detailsId, setDetailsId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ limit: "100" });
      if (status) query.set("status", status);
      if (rating) query.set("rating", rating);
      const response = await apiFetch(`/admin/reviews?${query}`, { auth: "required" });
      const body = await response.json() as { data?: { items: ModeratedReview[]; totals: typeof totals }; message?: string };
      if (!response.ok) throw new Error(body.message || "Could not load reviews");
      setReviews(body.data?.items ?? []);
      setTotals(body.data?.totals ?? { overall: 0, visible: 0, hidden: 0 });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load reviews");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { void load(); }, [status, rating]);

  async function moderate(review: ModeratedReview) {
    const action = review.status === "visible" ? "hide" : "restore";
    try {
      const response = await apiFetch(`/admin/reviews/${review._id}/${action}`, {
        auth: "required",
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: "{}"
      });
      const body = await response.json() as { message?: string };
      if (!response.ok) throw new Error(body.message || `Could not ${action} review`);
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : `Could not ${action} review`);
    }
  }

  return <section className="adminManagement">
    <div className="adminPanelHeading"><div><p className="eyebrow">Review moderation</p><h2>Manage reviews</h2><p>Review buyer feedback and moderate visibility.</p></div></div>
    <div className="adminStatGrid reviewAdminStats">
      <AdminStat label="All reviews" value={totals.overall} />
      <AdminStat label="Visible" value={totals.visible} />
      <AdminStat label="Hidden" value={totals.hidden} />
    </div>
    <div className="adminToolbar">
      <select aria-label="Filter by status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option><option value="visible">Visible</option><option value="hidden">Hidden</option></select>
      <select aria-label="Filter by rating" value={rating} onChange={(event) => setRating(event.target.value)}><option value="">All ratings</option>{[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} stars</option>)}</select>
    </div>
    {loading && <div className="adminEmpty"><strong>Loading reviews...</strong></div>}
    {error && <p className="errorMessage">{error}</p>}
    {!loading && !error && reviews.length === 0 && <div className="adminEmpty"><strong>No reviews found</strong><p>Reviews will appear here as buyers submit them.</p></div>}
    {!loading && reviews.length > 0 && <div className="sellerApprovalList">{reviews.map((review) => <article className="sellerApprovalCard reviewAdminCard" key={review._id}>
      <div className="reviewCardContent">
        <strong>{review.listingName ?? "Listing"} · {review.rating} / 5 stars</strong>
        <small>Buyer: {review.reviewer?.name ?? review.reviewerId} · Seller: {review.seller?.businessName || review.seller?.name || review.sellerId} · {new Date(review.createdAt).toLocaleDateString()} · {review.status}</small>
        <p>{review.comment}</p>
        <button className="textButton" type="button" onClick={() => setDetailsId(detailsId === review._id ? null : review._id)}>{detailsId === review._id ? "Hide details" : "View details"}</button>
        {detailsId === review._id && <p>Order {review.orderId} · Listing ID {review.listingId} · Seller ID {review.sellerId} · Buyer ID {review.reviewerId}</p>}
      </div>
      <div className="sellerApprovalActions"><button className={review.status === "visible" ? "outlineButton" : "button"} type="button" onClick={() => void moderate(review)}>{review.status === "visible" ? "Hide review" : "Restore review"}</button></div>
    </article>)}</div>}
  </section>;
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
      <AdminAnalyticsPanel />
    </>
  );
}

function AdminAnalyticsPanel() {
  const [analytics, setAnalytics] = useState<{
    overview: DashboardAnalytics;
    revenue: RevenueMonth[];
    listings: ListingAnalytics;
    applications: SellerApplicationAnalytics;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const now = new Date();
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));
    const from = `${start.getUTCFullYear()}-${String(start.getUTCMonth() + 1).padStart(2, "0")}-01`;
    setLoading(true);
    setError("");

    Promise.all([
      apiRequest<DashboardAnalytics>("/admin/stats/overview", { auth: "required", signal: controller.signal }),
      apiRequest<RevenueMonth[]>(`/admin/stats/revenue?from=${from}`, { auth: "required", signal: controller.signal }),
      apiRequest<ListingAnalytics>("/admin/stats/listings", { auth: "required", signal: controller.signal }),
      apiRequest<SellerApplicationAnalytics>(`/admin/stats/seller-applications?from=${from}`, { auth: "required", signal: controller.signal })
    ])
      .then(([overview, revenue, listings, applications]) => {
        setAnalytics({ overview: overview.data, revenue: revenue.data, listings: listings.data, applications: applications.data });
      })
      .catch((reason: unknown) => {
        if (!(reason instanceof DOMException && reason.name === "AbortError")) {
          setError(reason instanceof Error ? reason.message : "Could not load platform analytics");
        }
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });

    return () => controller.abort();
  }, [reloadKey]);

  const revenueByMonth = new Map((analytics?.revenue ?? []).map((item) => [item._id, item.amountMinor]));
  const revenuePoints = analytics?.revenue.length ? lastTwelveMonths(revenueByMonth) : [];
  const listings = analytics?.listings;
  const approvalsByMonth = new Map((analytics?.applications.monthly ?? []).map((item) => [item._id, item.approved]));
  const approvalPoints = analytics?.applications.monthly.length ? lastTwelveMonths(approvalsByMonth) : [];

  return (
    <section aria-labelledby="admin-analytics-title" className="adminManagement analyticsPanel">
      <p className="eyebrow">Platform-wide reporting</p>
      <h2 id="admin-analytics-title">Marketplace analytics</h2>
      {loading && <div className="adminEmpty" role="status"><strong>Loading platform analytics...</strong></div>}
      {!loading && error && <div role="alert"><p className="errorMessage">{error}</p><button className="analyticsRetry" onClick={() => setReloadKey((value) => value + 1)} type="button">Retry</button></div>}
      {!loading && !error && analytics && <>
        <div className="analyticsMetrics">
          <div className="analyticsMetric">Registered accounts<strong>{analytics.overview.userCount.toLocaleString()}</strong></div>
          <div className="analyticsMetric">Seller accounts<strong>{analytics.overview.sellerCount.toLocaleString()}</strong></div>
          <div className="analyticsMetric">Pending applications<strong>{analytics.overview.pendingApplications.toLocaleString()}</strong></div>
        </div>
        <div className="analyticsGrid">
          <MonthlyRevenueChart emptyMessage="No paid revenue recorded in the recent 12-month period." points={revenuePoints} title="Monthly paid revenue · last 12 months" />
          <CountDistribution
            emptyMessage="No listing status data is available."
            items={(listings?.statuses ?? []).map((item) => ({ label: item._id, count: item.count }))}
            title="Listing status distribution · all listings"
          />
          <CountDistribution
            emptyMessage="No order status data is available."
            items={analytics.overview.orderStats.map((item) => ({ label: item._id, count: item.count }))}
            title="Orders by fulfillment status"
          />
          <CountDistribution
            emptyMessage="No category listing data is available."
            items={(listings?.categories ?? []).map((item) => ({ label: item.category || "Uncategorized", count: item.count }))}
            title="Top categories by listing count"
          />
          <CountDistribution
            emptyMessage="No seller application data is available."
            items={(analytics.applications.statuses ?? []).map((item) => ({ label: item._id, count: item.count }))}
            title="Seller application status distribution"
          />
          <MonthlyRevenueChart
            emptyMessage="No seller applications were reviewed in the recent 12-month period."
            formatValue={(value) => `${value.toLocaleString()} applications`}
            note="Applications approved per month, grouped by review date."
            points={approvalPoints}
            title="Monthly seller approvals · last 12 months"
            unitLabel="applications"
          />
        </div>
      </>}
    </section>
  );
}

function AdminStat({ label, value }: { label: string; value: string | number }) {
  return <article className="adminStat"><span>{label}</span><strong>{value}</strong><small>Live platform metric</small></article>;
}

type AdminUser = {
  _id: string;
  name?: string;
  email?: string;
  image?: string | null;
  role: "user" | "seller";
  sellerStatus?: string;
  isBanned?: boolean;
  banReason?: string | null;
  bannedAt?: string | null;
  suspensionUntil?: string | null;
  createdAt?: string;
  accountStatus: "active" | "banned" | "suspended";
};
type AdminUserDetails = AdminUser & {
  image?: string | null;
  phone?: string | null;
  address?: unknown;
  businessName?: string | null;
  businessDescription?: string | null;
  bannedAt?: string | null;
  suspensionReason?: string | null;
};
type AdminUserOrder = {
  _id: string;
  orderNumber: string;
  amountMinor: number;
  currency: string;
  fulfillmentStatus: string;
  financialStatus: string;
  createdAt: string;
  listingSnapshot?: { title?: string; description?: string; images?: string[]; priceMinor?: number; currency?: string };
};
type Paginated<T> = { items?: T[]; orders?: T[]; total: number; page: number; limit: number; totalPages: number };
type UserAction = { user: AdminUser; action: "ban" | "unban" | "promote" };

function AdminUsersPanel() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "active" | "banned" | "suspended">("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [details, setDetails] = useState<AdminUserDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");
  const [ordersVisible, setOrdersVisible] = useState(false);
  const [orders, setOrders] = useState<AdminUserOrder[]>([]);
  const [ordersPage, setOrdersPage] = useState(1);
  const [ordersTotalPages, setOrdersTotalPages] = useState(0);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState("");
  const [action, setAction] = useState<UserAction | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState("");
  const [banReason, setBanReason] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [businessDescription, setBusinessDescription] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError("");
      const query = new URLSearchParams({ page: String(page), limit: "20" });
      if (search.trim()) query.set("search", search.trim());
      if (statusFilter) query.set("status", statusFilter);
      apiRequest<Paginated<AdminUser>>(`/admin/users?${query}`, { auth: "required", signal: controller.signal })
        .then((result) => {
          setUsers(result.data.items ?? []);
          setTotal(result.data.total);
          setTotalPages(result.data.totalPages);
        })
        .catch((reason: unknown) => {
          if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not load users");
        })
        .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [page, refreshKey, search, statusFilter]);

  useEffect(() => {
    if (!selectedUserId) {
      setDetails(null);
      setDetailsError("");
      return;
    }
    const controller = new AbortController();
    setDetailsLoading(true);
    setDetailsError("");
    setOrdersVisible(false);
    setOrders([]);
    apiRequest<AdminUserDetails>(`/admin/users/${encodeURIComponent(selectedUserId)}`, { auth: "required", signal: controller.signal })
      .then((result) => setDetails(result.data))
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) setDetailsError(reason instanceof Error ? reason.message : "Could not load user details");
      })
      .finally(() => { if (!controller.signal.aborted) setDetailsLoading(false); });
    return () => controller.abort();
  }, [selectedUserId, refreshKey]);

  useEffect(() => {
    if (!selectedUserId || !ordersVisible) return;
    const controller = new AbortController();
    setOrdersLoading(true);
    setOrdersError("");
    const query = new URLSearchParams({ page: String(ordersPage), limit: "10" });
    apiRequest<Paginated<AdminUserOrder>>(`/admin/users/${encodeURIComponent(selectedUserId)}/orders?${query}`, { auth: "required", signal: controller.signal })
      .then((result) => {
        setOrders(result.data.orders ?? []);
        setOrdersTotalPages(result.data.totalPages);
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) setOrdersError(reason instanceof Error ? reason.message : "Could not load orders");
      })
      .finally(() => { if (!controller.signal.aborted) setOrdersLoading(false); });
    return () => controller.abort();
  }, [ordersPage, ordersVisible, selectedUserId]);

  function openAction(user: AdminUser, nextAction: UserAction["action"]) {
    setAction({ user, action: nextAction });
    setActionError("");
    setBanReason("");
    setBusinessName("");
    setBusinessDescription("");
  }

  async function confirmAction() {
    if (!action) return;
    if (action.action === "ban" && !banReason.trim()) {
      setActionError("Enter a reason for banning this user.");
      return;
    }
    if (action.action === "promote" && (businessName.trim().length < 2 || businessDescription.trim().length < 10)) {
      setActionError("Enter a business name and a description of at least 10 characters.");
      return;
    }
    setActionLoading(true);
    setActionError("");
    try {
      if (action.action === "promote") {
        const result = await apiRequest<{ user: AdminUserDetails }>(`/admin/users/${encodeURIComponent(action.user._id)}/promote`, {
          auth: "required",
          method: "PATCH",
          body: JSON.stringify({ businessName: businessName.trim(), businessDescription: businessDescription.trim() })
        });
        const promotedUser = result.data.user;
        setSelectedUserId(promotedUser._id);
        setDetails(promotedUser);
        setDetailsError("");
        setDetailsLoading(false);
        setOrdersVisible(false);
        setOrders([]);
        setAction(null);
        setRefreshKey((value) => value + 1);
        showToast("User promoted and approved as seller");
      } else {
        await apiRequest(`/admin/users/${encodeURIComponent(action.user._id)}/${action.action}`, {
          auth: "required",
          method: "PATCH",
          body: JSON.stringify(action.action === "ban" ? { reason: banReason.trim() } : {})
        });
        showToast(action.action === "ban" ? "User banned" : "User unbanned");
        if (selectedUserId === action.user._id) setSelectedUserId(null);
        setAction(null);
        setRefreshKey((value) => value + 1);
      }
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Could not update user");
    } finally {
      setActionLoading(false);
    }
  }

  const dateLabel = (value?: string) => value ? new Date(value).toLocaleDateString() : "—";
  const timestampLabel = (value?: string | null) => value ? new Date(value).toLocaleString() : "—";

  return <section className="adminManagement adminUsersManagement">
    <div className="adminPanelHeading">
      <div><p className="eyebrow">Administration</p><h2>Manage users</h2><p>Search buyer accounts, review account details and manage access or seller approvals.</p></div>
    </div>
    <div className="adminToolbar adminUsersToolbar">
      <input aria-label="Search users by name or email" placeholder="Search users by name or email" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
      <select aria-label="Filter users by account status" value={statusFilter} onChange={(event) => {
        const value = event.target.value;
        setStatusFilter(value === "active" || value === "banned" || value === "suspended" ? value : "");
        setPage(1);
      }}>
        <option value="">All statuses</option><option value="active">Active</option><option value="banned">Banned</option><option value="suspended">Suspended</option>
      </select>
      <span>{total} user{total === 1 ? "" : "s"}</span>
    </div>
    {error && <p className="errorMessage" role="alert">{error}</p>}
    {loading && <div className="adminEmpty"><strong>Loading users...</strong></div>}
    {!loading && !error && users.length === 0 && <div className="adminEmpty"><strong>No users found</strong><p>Try a different name or email search.</p></div>}
    {!loading && users.length > 0 && <div className="adminDataTable adminUsersTableWrap">
      <table className="adminUsersTable">
        <thead><tr><th>User</th><th>Role</th><th>Account status</th><th>Registered</th><th>Actions</th></tr></thead>
        <tbody>{users.map((user) => <tr key={user._id}>
          <td><div className="adminUserIdentity">
            {user.image ? <img src={user.image} alt="" /> : <span>{(user.name || "U").slice(0, 1).toUpperCase()}</span>}
            <div><strong>{user.name || "Unnamed user"}</strong><small>{user.email || "No email"}</small></div>
          </div></td>
          <td>{user.role}{user.role === "seller" && user.sellerStatus && <small>Seller status: {user.sellerStatus}</small>}</td>
          <td><span className={`adminUserStatus ${user.accountStatus}`}>{user.accountStatus}</span></td>
          <td>{dateLabel(user.createdAt)}</td>
          <td className="adminUserActions">
            <button className="adminUserActionButton adminUserActionDetails" type="button" onClick={() => setSelectedUserId(selectedUserId === user._id ? null : user._id)}>{selectedUserId === user._id ? "Hide details" : "Details"}</button>
            {user.role === "user" && (user.accountStatus === "banned"
              ? <button className="adminUserActionButton adminUserActionUnban" type="button" onClick={() => openAction(user, "unban")}>Unban</button>
              : <button className="adminUserActionButton adminUserActionBan" type="button" onClick={() => openAction(user, "ban")}>Ban</button>)}
            {user.role === "user" && user.accountStatus === "active" && user.sellerStatus !== "approved" && <button className="adminUserActionButton adminUserActionPromote" type="button" onClick={() => openAction(user, "promote")}>Promote to seller</button>}
          </td>
        </tr>)}</tbody>
      </table>
    </div>}
    {!loading && totalPages > 1 && <div className="adminUsersPagination">
      <span>Page {page} of {totalPages}</span>
      <div><button className="outlineButton adminUserPaginationButton" type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button><button className="outlineButton adminUserPaginationButton" type="button" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>Next</button></div>
    </div>}
    {selectedUserId && <section className="adminUserDetailsPanel" aria-labelledby="admin-user-details-heading">
      <div className="adminPanelHeading"><div className="adminUserDetailsHeading">
        {details?.image ? <img src={details.image} alt="" /> : <span>{(details?.name || "U").slice(0, 1).toUpperCase()}</span>}
        <div><p className="eyebrow">Account details</p><h3 id="admin-user-details-heading">{details?.name || "User details"}</h3></div>
      </div><button className="adminUserCloseButton" type="button" onClick={() => setSelectedUserId(null)}>Close</button></div>
      {detailsLoading && <p>Loading user details...</p>}
      {detailsError && <p className="errorMessage" role="alert">{detailsError}</p>}
      {details && <>
        <dl className="adminUserDetailGrid">
          <div><dt>Email</dt><dd>{details.email || "—"}</dd></div>
          <div><dt>Phone</dt><dd>{details.phone || "—"}</dd></div>
          <div><dt>Role</dt><dd>{details.role}</dd></div>
          <div><dt>Account status</dt><dd>{details.accountStatus}</dd></div>
          <div><dt>Seller review</dt><dd>{details.sellerStatus || "none"}</dd></div>
          <div><dt>Registered</dt><dd>{dateLabel(details.createdAt)}</dd></div>
          {details.businessName && <div><dt>Business name</dt><dd>{details.businessName}</dd></div>}
          {details.businessDescription && <div><dt>Business description</dt><dd>{details.businessDescription}</dd></div>}
          {details.banReason && <div><dt>Ban reason</dt><dd>{details.banReason}</dd></div>}
          {details.bannedAt && <div><dt>Banned at</dt><dd>{timestampLabel(details.bannedAt)}</dd></div>}
          {details.address !== undefined && details.address !== null && <div className="adminUserAddress"><dt>Address</dt><dd>{typeof details.address === "string" ? details.address : JSON.stringify(details.address)}</dd></div>}
        </dl>
        {(details.role === "user" || details.role === "seller") && <button className="outlineButton adminUserOrdersButton" type="button" onClick={() => { setOrdersVisible((value) => !value); setOrdersPage(1); }}>{ordersVisible ? "Hide orders" : "View orders"}</button>}
        {ordersVisible && (details.role === "user" || details.role === "seller") && <div className="adminUserOrders">
          <h4>Order history</h4>
          {ordersLoading && <p>Loading orders...</p>}
          {ordersError && <p className="errorMessage" role="alert">{ordersError}</p>}
          {!ordersLoading && !ordersError && orders.length === 0 && <p>No orders found for this user.</p>}
          {!ordersLoading && orders.length > 0 && <>
            <div className="adminUserOrderList">{orders.map((order) => <article key={order._id}>
              <strong>{order.orderNumber}<small>ID: {order._id}</small></strong>
              <div className="adminUserOrderProduct">
                {order.listingSnapshot?.images?.[0] && <img src={order.listingSnapshot.images[0]} alt="" />}
                <div><strong>{order.listingSnapshot?.title || "Marketplace order"}</strong>{order.listingSnapshot?.description && <small>{order.listingSnapshot.description}</small>}</div>
              </div>
              <span>{order.fulfillmentStatus} · {order.financialStatus}</span>
              <span>{order.currency} {(order.amountMinor / 100).toLocaleString()}</span><small>{dateLabel(order.createdAt)}</small>
            </article>)}</div>
            {ordersTotalPages > 1 && <div className="adminUsersPagination"><span>Page {ordersPage} of {ordersTotalPages}</span><div>
              <button className="outlineButton adminUserPaginationButton" type="button" disabled={ordersPage <= 1} onClick={() => setOrdersPage((value) => value - 1)}>Previous</button>
              <button className="outlineButton adminUserPaginationButton" type="button" disabled={ordersPage >= ordersTotalPages} onClick={() => setOrdersPage((value) => value + 1)}>Next</button>
            </div></div>}
          </>}
        </div>}
      </>}
    </section>}
    <ConfirmDialog
      open={Boolean(action)}
      title={action?.action === "promote" ? "Approve this user as a seller?" : action?.action === "ban" ? "Ban this user?" : "Unban this user?"}
      description={action?.action === "promote"
        ? "This immediately approves the account as a seller and grants access to seller features. The approval is recorded on the seller application."
        : action?.action === "ban"
          ? "This blocks the user from protected APIs. You can unban the account later."
          : "This restores the user's access to protected APIs."}
      confirmLabel={action?.action === "promote" ? "Approve seller" : action?.action === "ban" ? "Ban user" : "Unban user"}
      destructive={action?.action === "ban"}
      loading={actionLoading}
      confirmDisabled={(action?.action === "ban" && !banReason.trim()) || (action?.action === "promote" && (businessName.trim().length < 2 || businessDescription.trim().length < 10))}
      onConfirm={() => void confirmAction()}
      onOpenChange={(open) => { if (!open && !actionLoading) setAction(null); }}
    >
      {action?.action === "ban" && <label className="adminUserDialogField">Ban reason (required)<textarea required minLength={1} maxLength={500} value={banReason} onChange={(event) => setBanReason(event.target.value)} /></label>}
      {action?.action === "promote" && <>
        <label className="adminUserDialogField">Business name<input maxLength={120} value={businessName} onChange={(event) => setBusinessName(event.target.value)} /></label>
        <label className="adminUserDialogField">Business description<textarea minLength={10} maxLength={1000} value={businessDescription} onChange={(event) => setBusinessDescription(event.target.value)} /></label>
        <p className="adminUserFormHint">Seller business details are recorded with this immediate approval.</p>
      </>}
      {actionError && <p className="errorMessage" role="alert">{actionError}</p>}
    </ConfirmDialog>
  </section>;
}

function CategoryManagementPanel() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editing, setEditing] = useState<Category | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({ name: "", description: "" });

  async function loadCategories() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${apiBaseUrl}/categories?activeOnly=false`, { credentials: "include", cache: "no-store" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Could not load categories");
      setCategories(Array.isArray(body.data) ? body.data : []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load categories");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadCategories(); }, []);

  function openForm(category?: Category) {
    setError("");
    setSuccess("");
    setEditing(category ?? null);
    setFormOpen(true);
    setForm({ name: category?.name ?? "", description: category?.description ?? "" });
  }

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = form.name.trim();
    const description = form.description.trim();
    if (name.length < 2 || name.length > 80) {
      setError("Category name must be between 2 and 80 characters.");
      return;
    }
    if (description.length > 500) {
      setError("Description must be 500 characters or fewer.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const response = await apiFetch(`/categories${editing ? `/${editing._id}` : ""}`, {
        auth: "required",
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name, description })
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Could not save category");
      setSuccess(editing ? "Category updated." : "Category created.");
      setEditing(null);
      setFormOpen(false);
      setForm({ name: "", description: "" });
      await loadCategories();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save category");
    } finally {
      setSaving(false);
    }
  }

  async function deleteCategory(category: Category) {
    if (!window.confirm(`Delete "${category.name}"? This cannot be undone.`)) return;
    setDeletingId(category._id);
    setError("");
    setSuccess("");
    try {
      const response = await apiFetch(`/categories/${category._id}`, { auth: "required", method: "DELETE" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Could not delete category");
      setSuccess("Category deleted.");
      await loadCategories();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete category");
    } finally {
      setDeletingId("");
    }
  }

  return (
    <section className="adminManagement">
      <div className="adminPanelHeading">
        <div><p className="eyebrow">Catalog structure</p><h2>Manage categories</h2><p>Create and maintain the categories used by marketplace listings.</p></div>
        <button className="button" type="button" onClick={() => openForm()}>Create category</button>
      </div>
      {error && !formOpen && <p className="categoryFeedback categoryError" role="alert">{error}</p>}
      {success && <p className="categoryFeedback categorySuccess" role="status">{success}</p>}
      <div className="categoryTableWrap">
        <div className="categoryTable">
          <div className="categoryTableHead"><span>Name</span><span>Description</span><span>Created</span><span>Actions</span></div>
          {loading ? <div className="adminEmpty"><p>Loading categories...</p></div> : categories.length === 0 ? (
            <div className="adminEmpty"><strong>No categories yet</strong><p>Create a category to organize marketplace listings.</p></div>
          ) : categories.map((category) => (
            <div className="categoryTableRow" key={category._id}>
              <strong>{category.name}</strong>
              <span>{category.description || "-"}</span>
              <span>{category.createdAt ? new Date(category.createdAt).toLocaleDateString() : "-"}</span>
              <div className="categoryActions">
                <button className="outlineButton" type="button" onClick={() => openForm(category)}>Edit</button>
                <button className="outlineButton categoryDeleteButton" type="button" disabled={deletingId === category._id} onClick={() => void deleteCategory(category)}>{deletingId === category._id ? "Deleting..." : "Delete"}</button>
              </div>
            </div>
          ))}
        </div>
      </div>
      {formOpen && (
        <div className="categoryDialogBackdrop">
          <section className="categoryDialog" role="dialog" aria-modal="true" aria-labelledby="categoryDialogTitle">
            <div className="categoryDialogHeading">
              <div><p className="eyebrow">Catalog structure</p><h3 id="categoryDialogTitle">{editing ? "Edit category" : "Create category"}</h3></div>
              <button className="categoryDialogClose" type="button" aria-label="Close dialog" onClick={() => setFormOpen(false)}>×</button>
            </div>
            <form onSubmit={saveCategory}>
              <label htmlFor="categoryName">Name</label>
              <input id="categoryName" autoFocus required minLength={2} maxLength={80} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
              <label htmlFor="categoryDescription">Description <span>(optional)</span></label>
              <textarea id="categoryDescription" maxLength={500} rows={4} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
              {error && <p className="categoryFeedback categoryError" role="alert">{error}</p>}
              <div className="categoryFormActions">
                <button className="outlineButton" type="button" disabled={saving} onClick={() => setFormOpen(false)}>Cancel</button>
                <button className="button" type="submit" disabled={saving}>{saving ? "Saving..." : editing ? "Save changes" : "Create category"}</button>
              </div>
            </form>
          </section>
        </div>
      )}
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
      const response = await apiFetch("/admin/listings", { auth: "required" });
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
    const response = await apiFetch(`/listings/${id}/${decision}`, {
      auth: "required",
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
