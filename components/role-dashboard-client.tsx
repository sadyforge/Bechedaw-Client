"use client";

import { FormEvent, useEffect, useState } from "react";
import { useDashboardAccess } from "./use-dashboard-access";
import DashboardAccessError from "./dashboard-access-error";
import BecomeSellerForm from "./become-seller-form";
import ListingForm from "./listing-form";
import ProfileSettingsForm from "./profile-settings-form";
import ConfirmDialog from "./confirm-dialog";
import NotificationBell from "./notification-bell";
import { showToast } from "./toast";
import { apiFetch, apiRequest } from "../lib/api/client";
import { CountDistribution, lastTwelveMonths, MonthlyRevenueChart } from "./analytics-charts";

type Role = "buyer" | "seller";
type Section = "overview" | "listings" | "create" | "edit" | "sales" | "purchases" | "orders" | "order-details" | "reviews" | "become-seller" | "profile";
type NavigationItem = { id: Section; label: string; icon: string };

type Listing = { _id: string; title: string; status: string; priceMinor: number; currency?: string; location?: string; createdAt?: string; rejectionReason?: string };
type WishlistItem = { _id: string; title: string; description: string; images: string[]; priceMinor: number; currency?: string; condition?: string | null; location?: string; status: string; available: boolean };
type Order = {
  _id: string;
  orderNumber: string;
  amountMinor: number;
  currency?: string;
  fulfillmentStatus: string;
  financialStatus: string;
  createdAt: string;
  listingSnapshot?: { title?: string };
  sellerSnapshot?: { name?: string; businessName?: string };
  buyerSnapshot?: { name?: string };
};
type OrderDetail = {
  _id: string;
  orderNumber: string;
  amountMinor: number;
  currency: string;
  fulfillmentStatus: string;
  financialStatus: string;
  createdAt: string;
  shippedAt?: string | null;
  deliveredAt?: string | null;
  shippingAddress?: { fullName?: string; line1?: string; line2?: string; city?: string; division?: string; postalCode?: string; country?: string };
  listingSnapshot?: { title?: string; condition?: string; location?: string; images?: string[] };
  sellerSnapshot?: { name?: string; businessName?: string | null };
  buyerSnapshot?: { name?: string };
  cancellation?: { reason: string; note?: string; actorId: string; cancelledAt: string } | null;
};
type PaymentRecord = {
  _id: string;
  status: string;
  transactionId?: string | null;
  provider: string;
  paidAt?: string | null;
  createdAt: string;
};
type Review = {
  _id: string;
  orderId: string;
  rating: number;
  comment: string;
  status: "visible" | "hidden";
  createdAt: string;
  updatedAt: string;
  listingName?: string;
  reviewer?: { name?: string };
};
type SellerSalesAnalytics = {
  monthlyRevenue: Array<{ _id: string; amountMinor: number; orders: number }>;
  orderStats: Array<{ _id: string; count: number }>;
};
type ReviewStats = { averageRating: number; totalReviews: number; ratingCounts: Record<1 | 2 | 3 | 4 | 5, number> };

type Account = { name?: string; email?: string; image?: string | null };
type Overview = {
  buyer?: { totalOrders: number; totalSpentMinor: number; wishlistCount: number };
  seller?: { listingStats?: Array<{ _id: string; count: number }>; totalOrdersReceived: number; totalRevenueMinor: number; reviewStats?: ReviewStats };
};

const authBaseUrl = process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "http://localhost:5000/api/auth";

const timelineSteps = ["pending", "confirmed", "shipped", "delivered"] as const;

const sellerNavigation: NavigationItem[] = [
  { id: "overview", label: "Overview", icon: "⌂" },
  { id: "listings", label: "My Listings", icon: "▧" },
  { id: "create", label: "Create Listing", icon: "+" },
  { id: "sales", label: "My Sales", icon: "≡" },
  { id: "purchases", label: "My Purchases", icon: "◇" },
  { id: "reviews", label: "Customer Reviews", icon: "★" },
  { id: "profile", label: "Profile", icon: "♙" }
];
const buyerNavigation: NavigationItem[] = [
  { id: "overview", label: "Overview", icon: "⌂" },
  { id: "orders", label: "My Orders", icon: "≡" },
  { id: "reviews", label: "My Reviews", icon: "★" },
  { id: "become-seller", label: "Become a Seller", icon: "+" },
  { id: "profile", label: "Profile", icon: "♙" }
];

function formatMoney(minor: number) {
  return `৳${(minor / 100).toLocaleString()}`;
}

async function loadData<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await apiFetch(path, { auth: "required", signal });
  const body = await response.json() as { data?: T; message?: string };
  if (!response.ok) throw new Error(body.message || "Could not load data");
  return body.data as T;
}

/** One-route dashboard: every section renders in this shell instead of opening another page. */
export default function RoleDashboardClient({ role, initialSection = "overview" }: { role: Role; initialSection?: Section }) {
  const { checking, accessError } = useDashboardAccess();
  const isSeller = role === "seller";
  const navigation = isSeller ? sellerNavigation : buyerNavigation;
  const [section, setSection] = useState<Section>(initialSection);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [account, setAccount] = useState<Account>({});
  const [overview, setOverview] = useState<Overview>({});
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState("");
  const [sellerReviewStats, setSellerReviewStats] = useState<ReviewStats | null>(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("section") as Section | null;
    const requestedId = params.get("id");
    if (requested && navigation.some((item) => item.id === requested)) {
      setSection(requested);
      if (requested === "edit" && requestedId) setEditingId(requestedId);
      if (requested === "order-details" && requestedId) setOrderId(requestedId);
    }
    fetch(`${authBaseUrl}/get-session`, { credentials: "include", cache: "no-store" }).then((response) => response.json()).then((body) => { if (active) setAccount(body.user ?? {}); }).catch(() => undefined);
    setOverviewLoading(true);
    setOverviewError("");
    apiRequest<Overview>("/dashboard/overview", { auth: "required", signal: controller.signal })
      .then((result) => { if (active) setOverview(result.data); })
      .catch((reason: unknown) => { if (active && !(reason instanceof DOMException && reason.name === "AbortError")) setOverviewError(reason instanceof Error ? reason.message : "Could not load account analytics"); })
      .finally(() => { if (active) setOverviewLoading(false); });
    if (role === "seller") {
      loadData<{ stats: ReviewStats }>("/sellers/me/reviews", controller.signal)
        .then((result) => { if (active) setSellerReviewStats(result.stats); })
        .catch(() => undefined);
    }
    return () => { active = false; controller.abort(); };
  }, [role]); // eslint-disable-line react-hooks/exhaustive-deps

  if (checking) return <main className="stateMessage pageShell">Checking dashboard access...</main>;
  if (accessError) return <DashboardAccessError />;

  const go = (next: Section, id?: string) => {
    if (next === "edit") setEditingId(id ?? null);
    if (next === "order-details") setOrderId(id ?? null);
    setSection(next);
    // Keep the deep link in sync without leaving the dashboard route.
    const url = new URL(window.location.href);
    url.searchParams.set("section", next);
    if (id) url.searchParams.set("id", id);
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  };
  const reload = () => setRefreshKey((current) => current + 1);
  const title = section === "edit" ? "Edit listing" : navigation.find((item) => item.id === section)?.label ?? "Overview";

  return (
    <main className="adminAppShell roleAppShell">
      <aside className="adminSidebar">
        <a className="brand" href="/">Bechedaw<span>.com</span></a>
        <div className="adminProfile">
          {account.image ? <img src={account.image} alt="" /> : <span>{(account.name ?? "U").slice(0, 1).toUpperCase()}</span>}
          <div><strong>{account.name ?? "Account user"}</strong><small>{account.email ?? "Loading account"}</small></div>
        </div>
        <p className="dashboardRole">{isSeller ? "Seller workspace" : "Buyer workspace"}</p>
        <nav className="adminNav">
          {navigation.map((item) => (
            <button key={item.id} className={section === item.id || (item.id === "listings" && section === "edit") ? "active" : ""} type="button" onClick={() => go(item.id)}>
              <span>{item.icon}</span>{item.label}
            </button>
          ))}
        </nav>
        <a className="adminBackLink" href="/">← Marketplace</a>
      </aside>
      <section className="adminMain">
        <header className="adminTopbar">
          <div><p className="eyebrow">{isSeller ? "Seller workspace" : "Your account"}</p><h1>{title}</h1></div>
          <div className="topbarActions"><NotificationBell /><span className="adminLiveBadge">{isSeller ? "Approved seller" : "Buyer account"}</span></div>
        </header>
        {section === "overview" && <OverviewPanel role={role} overview={overview} overviewLoading={overviewLoading} overviewError={overviewError} sellerReviewStats={sellerReviewStats} onNavigate={go} />}
        {section === "listings" && <ListingsPanel refreshKey={refreshKey} onEdit={(id) => go("edit", id)} onChanged={reload} onCreate={() => go("create")} />}
        {section === "create" && <ListingForm onCancel={() => go("listings")} onSubmitted={() => { reload(); go("listings"); }} />}
        {section === "edit" && editingId && <ListingForm listingId={editingId} onCancel={() => go("listings")} onSubmitted={() => { reload(); go("listings"); }} />}
        {section === "sales" && <SalesPanel refreshKey={refreshKey} onChanged={reload} onViewDetails={(id) => go("order-details", id)} />}
        {section === "purchases" && <OrdersPanel refreshKey={refreshKey} onChanged={reload} isSeller onViewDetails={(id) => go("order-details", id)} />}
        {section === "orders" && <OrdersPanel refreshKey={refreshKey} onChanged={reload} onViewDetails={(id) => go("order-details", id)} />}
        {section === "order-details" && orderId && <OrderDetailsPanel orderId={orderId} isSeller={isSeller} onBack={() => go(isSeller ? "sales" : "orders")} />}
        {section === "reviews" && (isSeller ? <SellerReviewsPanel refreshKey={refreshKey} /> : <ReviewsPanel refreshKey={refreshKey} />)}
        {section === "become-seller" && <BecomeSellerForm />}
        {section === "profile" && <ProfileSettingsForm seller={isSeller} />}
      </section>
    </main>
  );
}

function OverviewPanel({ role, overview, overviewLoading, overviewError, sellerReviewStats, onNavigate }: { role: Role; overview: Overview; overviewLoading: boolean; overviewError: string; sellerReviewStats: ReviewStats | null; onNavigate: (section: Section) => void }) {
  const isSeller = role === "seller";
  const stats = isSeller
    ? [
        { label: "Total listings", value: overview.seller?.listingStats?.reduce((sum, item) => sum + item.count, 0) ?? 0 },
        { label: "Orders received", value: overview.seller?.totalOrdersReceived ?? 0 },
        { label: "Total revenue", value: formatMoney(overview.seller?.totalRevenueMinor ?? 0) },
        { label: "Review average", value: sellerReviewStats?.averageRating.toFixed(1) ?? "—" },
        { label: "Visible reviews", value: sellerReviewStats?.totalReviews ?? "—" }
      ]
    : [
        { label: "Total orders", value: overview.buyer?.totalOrders ?? 0 },
        { label: "Total spent", value: formatMoney(overview.buyer?.totalSpentMinor ?? 0) },
        { label: "Wishlist", value: overview.buyer?.wishlistCount ?? 0 }
      ];

  return (
    <>
      <div className="adminStatGrid roleStatGrid">
        {stats.map((stat) => <article className="adminStat" key={stat.label}><span>{stat.label}</span><strong>{stat.value}</strong><small>Live account metric</small></article>)}
      </div>
      <section className="adminWelcome">
        <p className="eyebrow">Recent activity</p>
        <h2>{isSeller ? "Manage your marketplace work." : "Everything about your buying activity."}</h2>
        <p>{isSeller ? "Create listings, monitor sales and fulfill buyer orders from one place." : "Track orders, save listings and manage your profile from one place."}</p>
      </section>
      <div className="adminQuickGrid">
        {isSeller ? <>
          <button type="button" onClick={() => onNavigate("listings")}><strong>My listings</strong><span>Review and edit your inventory</span></button>
          <button type="button" onClick={() => onNavigate("create")}><strong>Create listing</strong><span>Submit a new item for approval</span></button>
          <button type="button" onClick={() => onNavigate("sales")}><strong>My sales</strong><span>Fulfill orders placed by buyers</span></button>
        </> : <>
          <button type="button" onClick={() => onNavigate("orders")}><strong>My orders</strong><span>Track purchases and delivery</span></button>
          <button type="button" onClick={() => onNavigate("reviews")}><strong>My reviews</strong><span>Feedback you have published</span></button>
          <button type="button" onClick={() => onNavigate("become-seller")}><strong>Become a seller</strong><span>Apply to sell on Bechedaw</span></button>
        </>}
      </div>
      {isSeller && <div className="sellerReviewBreakdown" aria-label="Visible customer review counts by rating">
        {[5, 4, 3, 2, 1].map((rating) => <span key={rating}>{rating}★ <strong>{sellerReviewStats?.ratingCounts[rating as 1 | 2 | 3 | 4 | 5] ?? "—"}</strong></span>)}
      </div>}
      {isSeller && <SellerAnalyticsPanel listingStats={overview.seller?.listingStats} overviewLoading={overviewLoading} overviewError={overviewError} />}
    </>
  );
}

function SellerAnalyticsPanel({ listingStats, overviewLoading, overviewError }: { listingStats?: Array<{ _id: string; count: number }>; overviewLoading: boolean; overviewError: string }) {
  const [sales, setSales] = useState<Order[]>([]);
  const [analytics, setAnalytics] = useState<SellerSalesAnalytics | null>(null);
  const [salesLoading, setSalesLoading] = useState(true);
  const [salesError, setSalesError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setSalesLoading(true);
    setSalesError("");
    Promise.all([
      loadData<Order[]>("/orders/sales", controller.signal),
      loadData<SellerSalesAnalytics>("/orders/sales/analytics", controller.signal)
    ])
      .then(([orders, salesAnalytics]) => {
        setSales(orders);
        setAnalytics(salesAnalytics);
      })
      .catch((reason: unknown) => {
        if (!(reason instanceof DOMException && reason.name === "AbortError")) {
          setSalesError(reason instanceof Error ? reason.message : "Could not load seller sales");
        }
      })
      .finally(() => { if (!controller.signal.aborted) setSalesLoading(false); });
    return () => controller.abort();
  }, [reloadKey]);

  const revenueByMonth = new Map((analytics?.monthlyRevenue ?? []).map((item) => [item._id, item.amountMinor]));
  const recentRevenuePoints = analytics?.monthlyRevenue.length ? lastTwelveMonths(revenueByMonth) : [];
  const revenuePoints = recentRevenuePoints.some((point) => point.amountMinor > 0) ? recentRevenuePoints : [];
  const recentSales = sales.slice(0, 5);

  return (
    <section aria-labelledby="seller-analytics-title" className="adminManagement analyticsPanel">
      <p className="eyebrow">Your account only</p>
      <h2 id="seller-analytics-title">Seller performance</h2>
      {overviewLoading && <div className="adminEmpty" role="status"><strong>Loading your listing analytics...</strong></div>}
      {!overviewLoading && overviewError && <p className="errorMessage" role="alert">{overviewError}</p>}
      {!overviewLoading && !overviewError && <CountDistribution
        emptyMessage="You do not have listing status data yet."
        items={(listingStats ?? []).map((item) => ({ label: item._id, count: item.count }))}
        title="Your listing status summary"
      />}
      {!salesLoading && !salesError && <CountDistribution
        emptyMessage="You do not have order status data yet."
        items={(analytics?.orderStats ?? []).map((item) => ({ label: item._id, count: item.count }))}
        title="Your orders by fulfillment status"
      />}
      <div className="analyticsGrid">
        <div>
          {salesLoading && <div className="adminEmpty" role="status"><strong>Loading your sales...</strong></div>}
          {!salesLoading && salesError && <div role="alert"><p className="errorMessage">{salesError}</p><button className="analyticsRetry" onClick={() => setReloadKey((value) => value + 1)} type="button">Retry</button></div>}
          {!salesLoading && !salesError && <MonthlyRevenueChart
            emptyMessage="No paid orders in the recent 12-month period."
            points={revenuePoints}
            title="Your monthly paid sales · last 12 months"
          />}
        </div>
        <article className="analyticsCard">
          <h3>Recent sales activity</h3>
          {salesLoading && <p className="analyticsEmpty" role="status">Loading recent sales...</p>}
          {!salesLoading && salesError && <p className="analyticsEmpty" role="alert">Sales activity is unavailable.</p>}
          {!salesLoading && !salesError && recentSales.length === 0 && <p className="analyticsEmpty">No sales recorded yet.</p>}
          {!salesLoading && !salesError && recentSales.length > 0 && <ul className="analyticsRecentList">
            {recentSales.map((order) => (
              <li key={order._id}>
                <span>{order.listingSnapshot?.title ?? order.orderNumber}<br />{new Date(order.createdAt).toLocaleDateString()}</span>
                <strong>{formatMoney(order.amountMinor)}<br />{order.financialStatus} · {order.fulfillmentStatus}</strong>
              </li>
            ))}
          </ul>}
        </article>
      </div>
    </section>
  );
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return <div className="adminEmpty"><strong>{title}</strong><p>{description}</p></div>;
}

function usePanelData<T>(path: string, refreshKey: number) {
  const [items, setItems] = useState<T[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    setLoading(true);
    loadData<T[]>(path)
      .then((data) => { if (active) setItems(data ?? []); })
      .catch((loadError) => { if (active) setError(loadError instanceof Error ? loadError.message : "Could not load data"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [path, refreshKey]);
  return { items, error, loading, setItems };
}

function ListingsPanel({ refreshKey, onEdit, onChanged, onCreate }: { refreshKey: number; onEdit: (id: string) => void; onChanged: () => void; onCreate: () => void }) {
  const { items, error, loading, setItems } = usePanelData<Listing>("/listings/mine", refreshKey);
  const [message, setMessage] = useState("");
  const [pendingRemoval, setPendingRemoval] = useState<Listing | null>(null);
  const [removing, setRemoving] = useState(false);

  async function remove(id: string) {
    setMessage("");
    setRemoving(true);
    try {
      const response = await apiFetch(`/listings/${id}`, { auth: "required", method: "DELETE" });
      const body = await response.json() as { message?: string };
      if (!response.ok) throw new Error(body.message || "Could not remove listing");
      setItems((current) => current.filter((item) => item._id !== id));
      setMessage("Listing removed");
      showToast("Listing removed");
      onChanged();
    } catch (removeError) {
      setMessage(removeError instanceof Error ? removeError.message : "Could not remove listing");
    } finally {
      setRemoving(false);
    }
  }

  return (
    <section className="adminManagement">
      <div className="adminPanelHeading"><div><p className="eyebrow">Seller area</p><h2>My listings</h2><p>Create, edit and remove your own listings. Changes to live listings return to review.</p></div><button className="button" type="button" onClick={onCreate}>Create listing</button></div>
      {loading && <div className="adminEmpty"><strong>Loading listings...</strong></div>}
      {error && <p className="errorMessage">{error}</p>}
      {!loading && !error && items.length === 0 && <EmptyState title="No listings yet" description="Create your first listing to submit it for admin approval." />}
      {items.length > 0 && <div className="sellerApprovalList">{items.map((item) => (
        <article className="sellerApprovalCard" key={item._id}>
          <div><strong>{item.title}</strong><small>{formatMoney(item.priceMinor)} · {item.location ?? "Location not set"}</small><p>Status: {item.status}{item.rejectionReason ? ` · ${item.rejectionReason}` : ""}</p></div>
          <div className="sellerApprovalActions">
            <button className="button" type="button" onClick={() => onEdit(item._id)}>Edit</button>
            <button className="outlineButton" type="button" disabled={item.status === "sold" || item.status === "removed"} onClick={() => setPendingRemoval(item)}>Remove</button>
          </div>
        </article>
      ))}</div>}
      {message && <p className="successMessage">{message}</p>}
      <ConfirmDialog
        open={Boolean(pendingRemoval)}
        onOpenChange={(open) => { if (!open) setPendingRemoval(null); }}
        title="Remove this listing?"
        description={pendingRemoval ? `“${pendingRemoval.title}” will be removed from your listings and from the marketplace. This cannot be undone.` : "This listing will be removed."}
        confirmLabel="Remove listing"
        destructive
        loading={removing}
        onConfirm={async () => {
          if (!pendingRemoval) return;
          await remove(pendingRemoval._id);
          setPendingRemoval(null);
        }}
      />
    </section>
  );
}

export function WishlistPanel({ refreshKey = 0, onChanged }: { refreshKey?: number; onChanged?: () => void }) {
  const { items, error, loading, setItems } = usePanelData<WishlistItem>("/users/me/wishlist", refreshKey);
  const [message, setMessage] = useState("");

  async function remove(id: string) {
    setMessage("");
    try {
      const response = await apiFetch(`/users/me/wishlist/${encodeURIComponent(id)}`, { auth: "required", method: "DELETE" });
      const body = await response.json() as { message?: string };
      if (!response.ok) throw new Error(body.message || "Could not remove from wishlist");
      setItems((current) => current.filter((item) => item._id !== id));
      setMessage("Removed from wishlist");
      showToast("Removed from wishlist");
      onChanged?.();
    } catch (removeError) {
      setMessage(removeError instanceof Error ? removeError.message : "Could not remove from wishlist");
    }
  }

  return (
    <section className="adminManagement">
      <div className="adminPanelHeading"><div><p className="eyebrow">Saved items</p><h2>My wishlist</h2><p>Listings you saved while browsing. Unavailable items stay listed until you remove them.</p></div><span className="adminLiveBadge">{items.length} saved</span></div>
      {loading && <div className="adminEmpty"><strong>Loading wishlist...</strong></div>}
      {error && <p className="errorMessage">{error}</p>}
      {!loading && !error && items.length === 0 && <EmptyState title="No saved listings yet" description="Tap the heart on a listing to keep it here for later." />}
      {items.length > 0 && <div className="listingGrid">{items.map((item) => (
        <article className="listingCard" key={item._id}>
          <div className="listingCardLink">
            <div className="listingImage">{item.images[0] ? <img src={item.images[0]} alt={item.title} /> : <span>Bechedaw</span>}</div>
            <div className="listingCardBody">
              <span className="condition">{item.condition ?? "Unavailable"}</span>
              <h2>{item.title}</h2>
              <strong>{formatMoney(item.priceMinor)}</strong>
              <div className="buttonRow">
                {item.available ? <a className="outlineButton" href={`/listings/${item._id}`}>View Details</a> : <span className="statusBadge">{item.status === "deleted" ? "No longer available" : item.status}</span>}
                <button className="textButton" type="button" onClick={() => remove(item._id)}>Remove</button>
              </div>
            </div>
          </div>
        </article>
      ))}</div>}
      {message && <p className="successMessage">{message}</p>}
    </section>
  );
}

function SalesPanel({ refreshKey, onChanged, onViewDetails }: { refreshKey: number; onChanged: () => void; onViewDetails?: (id: string) => void }) {
  const { items, error, loading, setItems } = usePanelData<Order>("/orders/sales", refreshKey);
  const [message, setMessage] = useState("");

  async function ship(id: string) {
    try {
      const response = await apiFetch(`/orders/${id}/ship`, { auth: "required", method: "PATCH" });
      const body = await response.json() as { message?: string; data?: Order };
      if (!response.ok) throw new Error(body.message || "Could not mark order shipped");
      setItems((current) => current.map((item) => item._id === id ? body.data ?? { ...item, fulfillmentStatus: "shipped" } : item));
      setMessage("Order marked shipped");
      onChanged();
    } catch (shipError) {
      setMessage(shipError instanceof Error ? shipError.message : "Could not mark order shipped");
    }
  }

  return (
    <section className="adminManagement">
      <div className="adminPanelHeading"><div><p className="eyebrow">Seller area</p><h2>My sales</h2><p>Orders placed for your listings. Ship paid orders when they are confirmed.</p></div></div>
      {loading && <div className="adminEmpty"><strong>Loading sales...</strong></div>}
      {error && <p className="errorMessage">{error}</p>}
      {!loading && !error && items.length === 0 && <EmptyState title="No sales yet" description="Sales of your active listings will appear here." />}
      {items.length > 0 && <div className="sellerApprovalList">{items.map((item) => (
        <article className="sellerApprovalCard" key={item._id}>
          <div><strong>{item.listingSnapshot?.title ?? item.orderNumber}</strong><small>{item.orderNumber} · Buyer: {item.buyerSnapshot?.name ?? "Buyer"} · {formatMoney(item.amountMinor)}</small><p>Payment: {item.financialStatus} · Fulfillment: {item.fulfillmentStatus}</p></div>
          <div className="sellerApprovalActions">
            <button className="outlineButton" type="button" onClick={() => onViewDetails?.(item._id)}>View details</button>
            {item.financialStatus === "paid" && item.fulfillmentStatus === "confirmed" && <button className="button" type="button" onClick={() => ship(item._id)}>Mark shipped</button>}
          </div>
        </article>
      ))}</div>}
      {message && <p className="successMessage">{message}</p>}
    </section>
  );
}

function OrdersPanel({ refreshKey, onChanged, isSeller = false, onViewDetails }: { refreshKey: number; onChanged: () => void; isSeller?: boolean; onViewDetails?: (id: string) => void }) {
  const { items, error, loading, setItems } = usePanelData<Order>("/orders", refreshKey);
  const [message, setMessage] = useState("");
  const [reviewOrderId, setReviewOrderId] = useState<string | null>(null);
  const [reviewedOrderIds, setReviewedOrderIds] = useState<string[] | null>(null);

  useEffect(() => {
    loadData<Review[]>("/users/me/reviews")
      .then((reviews) => setReviewedOrderIds(reviews.map((review) => String(review.orderId))))
      .catch(() => setReviewedOrderIds(null));
  }, [refreshKey]);

  async function deliver(id: string) {
    try {
      const response = await apiFetch(`/orders/${id}/deliver`, { auth: "required", method: "PATCH" });
      const body = await response.json() as { message?: string; data?: Order };
      if (!response.ok) throw new Error(body.message || "Could not mark order delivered");
      setItems((current) => current.map((item) => item._id === id ? body.data ?? { ...item, fulfillmentStatus: "delivered" } : item));
      setMessage("Order marked delivered");
      onChanged();
    } catch (deliverError) {
      setMessage(deliverError instanceof Error ? deliverError.message : "Could not mark order delivered");
    }
  }

  return (
    <section className="adminManagement">
      <div className="adminPanelHeading"><div><p className="eyebrow">{isSeller ? "Seller area" : "Buyer capability"}</p><h2>{isSeller ? "My purchases" : "My orders"}</h2><p>Orders you placed. Delivered paid orders can be reviewed.</p></div></div>
      {loading && <div className="adminEmpty"><strong>Loading orders...</strong></div>}
      {error && <p className="errorMessage">{error}</p>}
      {!loading && !error && items.length === 0 && <EmptyState title={isSeller ? "No purchases found" : "No orders found"} description="Orders will show listing title, amount, payment status and delivery status." />}
      {items.length > 0 && <div className="sellerApprovalList">{items.map((item) => (
        <article className="sellerApprovalCard" key={item._id}>
          <div><strong>{item.listingSnapshot?.title ?? item.orderNumber}</strong><small>{item.orderNumber} · {formatMoney(item.amountMinor)}</small><p>Payment: {item.financialStatus} · Fulfillment: {item.fulfillmentStatus}</p></div>
          <div className="sellerApprovalActions">
            <button className="outlineButton" type="button" onClick={() => onViewDetails?.(item._id)}>View details</button>
            {item.financialStatus === "paid" && item.fulfillmentStatus === "shipped" && <button className="button" type="button" onClick={() => deliver(item._id)}>Mark delivered</button>}
            {reviewedOrderIds !== null && !reviewedOrderIds.includes(item._id) && item.financialStatus === "paid" && item.fulfillmentStatus === "delivered" && <button className="outlineButton" type="button" onClick={() => setReviewOrderId(item._id)}>Write review</button>}
          </div>
          {reviewOrderId === item._id && <ReviewForm orderId={item._id} onDone={(text) => { setReviewOrderId(null); setReviewedOrderIds((current) => [...(current ?? []), item._id]); setMessage(text); onChanged(); }} />}
        </article>
      ))}</div>}
      {reviewedOrderIds === null && !loading && <p className="errorMessage">Could not verify existing reviews. Refresh to try again before writing a review.</p>}
      {message && <p className="successMessage">{message}</p>}
    </section>
  );
}

function ReviewForm({ orderId, onDone }: { orderId: string; onDone: (message: string) => void }) {
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const comment = String(form.get("comment") ?? "").trim();
      const response = await apiFetch(`/orders/${orderId}/review`, {
        auth: "required",
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ rating: Number(form.get("rating")), comment })
      });
      const body = await response.json() as { message?: string };
      if (!response.ok) throw new Error(body.message || "Could not submit review");
      onDone("Review submitted");
    } catch (reviewError) {
      setError(reviewError instanceof Error ? reviewError.message : "Could not submit review");
    }
  }
  return <form className="dashboardForm" onSubmit={submit}><label>Rating<select name="rating" defaultValue="5" required>{[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value} star{value > 1 ? "s" : ""}</option>)}</select></label><label>Comment<textarea name="comment" rows={3} minLength={10} maxLength={1000} required placeholder="Share at least 10 characters about your experience" /></label>{error && <p className="errorMessage">{error}</p>}<button className="button" type="submit">Submit review</button></form>;
}

function ReviewsPanel({ refreshKey }: { refreshKey: number }) {
  const { items, error, loading } = usePanelData<Review>("/users/me/reviews", refreshKey);
  const [editing, setEditing] = useState<string | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [message, setMessage] = useState("");
  useEffect(() => { setReviews(items); }, [items]);

  async function saveReview(event: FormEvent<HTMLFormElement>, review: Review) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = { rating: Number(form.get("rating")), comment: String(form.get("comment") ?? "").trim() };
    try {
      const response = await apiFetch(`/reviews/${review._id}`, {
        auth: "required",
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(input)
      });
      const body = await response.json() as { data?: Review; message?: string };
      if (!response.ok) throw new Error(body.message || "Could not update review");
      setReviews((current) => current.map((item) => item._id === review._id ? body.data ?? { ...item, ...input, updatedAt: new Date().toISOString() } : item));
      setEditing(null);
      setMessage("Review updated");
      showToast("Review updated");
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Could not update review");
    }
  }

  return (
    <section className="adminManagement">
      <div className="adminPanelHeading"><div><p className="eyebrow">Buyer capability</p><h2>My reviews</h2><p>Feedback you published for delivered orders.</p></div></div>
      {loading && <div className="adminEmpty"><strong>Loading reviews...</strong></div>}
      {error && <p className="errorMessage">{error}</p>}
      {!loading && !error && items.length === 0 && <EmptyState title="No reviews yet" description="Review a delivered order from My Orders to see it here." />}
      {reviews.length > 0 && <div className="sellerApprovalList">{reviews.map((item) => (
        <article className="sellerApprovalCard" key={item._id}>
          <div className="reviewCardContent">
            <strong>{item.listingName ?? "Purchased listing"}</strong>
            <small>{item.rating} / 5 stars · {new Date(item.createdAt).toLocaleDateString()} · {item.status}</small>
            {editing === item._id ? <form className="dashboardForm" onSubmit={(event) => void saveReview(event, item)}>
              <label>Rating<select name="rating" defaultValue={String(item.rating)}>{[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value} star{value > 1 ? "s" : ""}</option>)}</select></label>
              <label>Comment<textarea name="comment" rows={3} minLength={10} maxLength={1000} defaultValue={item.comment} required /></label>
              <div className="sellerApprovalActions"><button className="button" type="submit">Save changes</button><button className="outlineButton" type="button" onClick={() => setEditing(null)}>Cancel</button></div>
            </form> : <><p>{item.comment}</p><button className="outlineButton" type="button" onClick={() => setEditing(item._id)}>Edit review</button></>}
          </div>
        </article>
      ))}</div>}
      {message && <p className={message === "Review updated" ? "successMessage" : "errorMessage"}>{message}</p>}
    </section>
  );
}

function SellerReviewsPanel({ refreshKey }: { refreshKey: number }) {
  const [result, setResult] = useState<{ items: Review[]; stats: ReviewStats } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [listingFilter, setListingFilter] = useState("");
  const [ratingFilter, setRatingFilter] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    loadData<{ items: Review[]; stats: ReviewStats }>("/sellers/me/reviews")
      .then((data) => { if (active) setResult(data); })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "Could not load customer reviews"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [refreshKey]);

  const items = (result?.items ?? []).filter((item) =>
    (!listingFilter || item.listingName === listingFilter) && (!ratingFilter || item.rating === Number(ratingFilter))
  );
  const listingNames = [...new Set((result?.items ?? []).map((item) => item.listingName ?? "Listing"))];

  return <section className="adminManagement">
    <div className="adminPanelHeading"><div><p className="eyebrow">Seller area</p><h2>Customer reviews</h2><p>Visible feedback from buyers about your listings.</p></div><span className="adminLiveBadge">{result?.stats.averageRating.toFixed(1) ?? "0.0"} average · {result?.stats.totalReviews ?? 0} visible</span></div>
    <div className="sellerReviewBreakdown">{[5, 4, 3, 2, 1].map((rating) => <span key={rating}>{rating}★ <strong>{result?.stats.ratingCounts[rating as 1 | 2 | 3 | 4 | 5] ?? 0}</strong></span>)}</div>
    <div className="adminToolbar">
      <select aria-label="Filter by listing" value={listingFilter} onChange={(event) => setListingFilter(event.target.value)}><option value="">All listings</option>{listingNames.map((name) => <option key={name}>{name}</option>)}</select>
      <select aria-label="Filter by rating" value={ratingFilter} onChange={(event) => setRatingFilter(event.target.value)}><option value="">All ratings</option>{[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} stars</option>)}</select>
    </div>
    {loading && <div className="adminEmpty"><strong>Loading customer reviews...</strong></div>}
    {error && <p className="errorMessage">{error}</p>}
    {!loading && !error && items.length === 0 && <EmptyState title="No reviews found" description="Visible customer reviews will appear here." />}
    {items.length > 0 && <div className="sellerApprovalList">{items.map((item) => <article className="sellerApprovalCard" key={item._id}>
      <div><strong>{item.listingName ?? "Listing"}</strong><small>{item.reviewer?.name ?? "Buyer"} · {item.rating} / 5 stars · {new Date(item.createdAt).toLocaleDateString()}</small><p>{item.comment}</p></div>
    </article>)}</div>}
  </section>;
}

function OrderDetailsPanel({ orderId, isSeller, onBack }: { orderId: string; isSeller: boolean; onBack: () => void }) {
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [reviewExists, setReviewExists] = useState<boolean | null>(null);
  const [pendingCancel, setPendingCancel] = useState<OrderDetail | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [sellerView, setSellerView] = useState(false);

  const loadOrder = async () => {
    setLoading(true);
    setError("");
    try {
      // Approved sellers reach this panel for both their sales and their own purchases.
      // Try the seller-scoped endpoint first, then fall back to the buyer-scoped one.
      let orderRes: OrderDetail;
      let viewingAsSeller = false;
      if (isSeller) {
        try {
          orderRes = await loadData<OrderDetail>(`/orders/sales/${orderId}`);
          viewingAsSeller = true;
        } catch {
          orderRes = await loadData<OrderDetail>(`/orders/${orderId}`);
        }
      } else {
        orderRes = await loadData<OrderDetail>(`/orders/${orderId}`);
      }
      const [paymentRes] = await Promise.all([
        loadData<PaymentRecord[]>(`/payments/order/${orderId}`).catch(() => []),
        loadData<Review[]>("/users/me/reviews")
          .then((reviews) => { setReviewExists(reviews.some((review) => String(review.orderId) === orderId)); return null; })
          .catch(() => { setReviewExists(null); return null; })
      ]);
      setSellerView(viewingAsSeller);
      setOrder(orderRes);
      setPayments(paymentRes ?? []);
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : "Order not found");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadOrder(); }, [orderId, isSeller]);

  async function markDelivered() {
    if (!order) return;
    setActionBusy(true);
    setMessage("");
    try {
      const response = await apiFetch(`/orders/${order._id}/deliver`, { auth: "required", method: "PATCH" });
      const body = await response.json() as { message?: string; data?: OrderDetail };
      if (!response.ok) throw new Error(body.message || "Could not mark order delivered");
      setOrder(body.data ?? { ...order, fulfillmentStatus: "delivered" });
      setMessage("Order marked delivered");
      showToast("Order marked delivered");
    } catch (reason: unknown) {
      const text = reason instanceof Error ? reason.message : "Could not mark order delivered";
      setMessage(text);
      showToast(text);
    } finally {
      setActionBusy(false);
    }
  }

  async function cancelOrder(reason: string) {
    if (!pendingCancel) return;
    setCancelling(true);
    setMessage("");
    try {
      const response = await apiFetch(`/orders/${pendingCancel._id}/cancel`, {
        auth: "required",
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ reason })
      });
      const body = await response.json() as { message?: string; data?: OrderDetail };
      if (!response.ok) throw new Error(body.message || "Could not cancel order");
      setOrder(body.data ?? { ...pendingCancel, fulfillmentStatus: "cancelled" });
      setMessage("Order cancelled");
      showToast("Order cancelled");
      setPendingCancel(null);
    } catch (reason: unknown) {
      const text = reason instanceof Error ? reason.message : "Could not cancel order";
      setMessage(text);
      showToast(text);
    } finally {
      setCancelling(false);
    }
  }

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!order) return;
    setActionBusy(true);
    setMessage("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await apiFetch(`/orders/${order._id}/review`, {
        auth: "required",
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ rating: Number(form.get("rating")), comment: String(form.get("comment") ?? "").trim() })
      });
      const body = await response.json() as { message?: string };
      if (!response.ok) throw new Error(body.message || "Could not submit review");
      setShowReview(false);
      setReviewExists(true);
      setMessage("Review submitted");
      showToast("Review submitted");
    } catch (reason: unknown) {
      const text = reason instanceof Error ? reason.message : "Could not submit review";
      setMessage(text);
      showToast(text);
    } finally {
      setActionBusy(false);
    }
  }

  function downloadReceipt() {
    if (!order) return;
    const paidPayment = payments.find((item) => item.status === "paid");
    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <title>Receipt ${order.orderNumber}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      padding: 40px 20px;
      color: #2e241f;
    }
    .receipt {
      max-width: 700px;
      margin: 0 auto;
      background: white;
      border-radius: 16px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
      overflow: hidden;
    }
    .receipt-header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 40px;
      text-align: center;
    }
    .receipt-header h1 {
      font-size: 32px;
      font-weight: 700;
      margin-bottom: 8px;
      letter-spacing: -0.5px;
    }
    .receipt-header p {
      font-size: 14px;
      opacity: 0.9;
      text-transform: uppercase;
      letter-spacing: 2px;
    }
    .receipt-body {
      padding: 40px;
    }
    .receipt-title {
      text-align: center;
      margin-bottom: 30px;
    }
    .receipt-title h2 {
      font-size: 24px;
      color: #667eea;
      margin-bottom: 8px;
    }
    .receipt-title p {
      color: #888;
      font-size: 14px;
    }
    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      margin-bottom: 30px;
    }
    .info-item {
      background: #f8f9fa;
      padding: 16px;
      border-radius: 8px;
      border-left: 4px solid #667eea;
    }
    .info-item.full {
      grid-column: span 2;
    }
    .info-item label {
      display: block;
      font-size: 12px;
      color: #888;
      text-transform: uppercase;
      letter-spacing: 1px;
      margin-bottom: 4px;
    }
    .info-item span {
      font-size: 16px;
      font-weight: 600;
      color: #2e241f;
    }
    .status-badge {
      display: inline-block;
      padding: 6px 16px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    .status-paid {
      background: #d4edda;
      color: #155724;
    }
    .status-unpaid {
      background: #f8d7da;
      color: #721c24;
    }
    .divider {
      height: 1px;
      background: #e9ecef;
      margin: 30px 0;
    }
    .total-section {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 24px;
      border-radius: 12px;
      text-align: center;
    }
    .total-section label {
      font-size: 14px;
      opacity: 0.9;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    .total-section span {
      font-size: 36px;
      font-weight: 700;
      margin-top: 8px;
    }
    .receipt-footer {
      padding: 30px 40px;
      background: #f8f9fa;
      text-align: center;
      border-top: 1px solid #e9ecef;
    }
    .receipt-footer p {
      color: #888;
      font-size: 13px;
    }
    .receipt-footer .logo {
      font-size: 18px;
      font-weight: 700;
      color: #667eea;
      margin-bottom: 8px;
    }
    @media print {
      body { background: white; padding: 0; }
      .receipt { box-shadow: none; border-radius: 0; }
    }
  </style>
</head>
<body>
  <div class="receipt">
    <div class="receipt-header">
      <h1>Bechedaw.com</h1>
      <p>Payment Receipt</p>
    </div>
    <div class="receipt-body">
      <div class="receipt-title">
        <h2>Order #${order.orderNumber}</h2>
        <p>${new Date(order.createdAt).toLocaleString()}</p>
      </div>
      <div class="info-grid">
        <div class="info-item">
          <label>Item</label>
          <span>${order.listingSnapshot?.title ?? "Listing"}</span>
        </div>
        <div class="info-item">
          <label>Seller</label>
          <span>${order.sellerSnapshot?.businessName || order.sellerSnapshot?.name || "Seller"}</span>
        </div>
        <div class="info-item">
          <label>Payment Status</label>
          <span class="status-badge ${order.financialStatus === 'paid' ? 'status-paid' : 'status-unpaid'}">${order.financialStatus}</span>
        </div>
        <div class="info-item">
          <label>Order Status</label>
          <span class="status-badge" style="background: #e2e6ea; color: #495057;">${order.fulfillmentStatus}</span>
        </div>
        ${paidPayment?.transactionId ? `<div class="info-item full"><label>Transaction ID</label><span style="font-family: monospace; font-size: 14px;">${paidPayment.transactionId}</span></div>` : ""}
      </div>
      <div class="divider"></div>
      <div class="total-section">
        <label>Total Amount</label>
        <span>${(order.amountMinor / 100).toLocaleString()} ${order.currency}</span>
      </div>
    </div>
    <div class="receipt-footer">
      <div class="logo">Bechedaw.com</div>
      <p>Thank you for your purchase!</p>
      <p>This receipt was generated on ${new Date().toLocaleString()}</p>
    </div>
  </div>
</body>
</html>`;
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `bechedaw-receipt-${order.orderNumber}.html`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const paidPayment = payments.find((item) => item.status === "paid");
  const currentStepIndex = order ? timelineSteps.indexOf(order.fulfillmentStatus as (typeof timelineSteps)[number]) : -1;

  return (
    <section className="adminManagement">
      <div className="adminPanelHeading">
        <div>
          <button className="textButton" type="button" onClick={onBack} style={{ marginBottom: 8 }}>← Back to orders</button>
          <p className="eyebrow">Order {order?.orderNumber ?? "Loading..."}</p>
          <h2>{order?.listingSnapshot?.title ?? "Order"}</h2>
          <p>{sellerView ? `Buyer: ${order?.buyerSnapshot?.name ?? "Buyer"}` : `Seller: ${order?.sellerSnapshot?.businessName || order?.sellerSnapshot?.name || "Seller"}`} · Placed {order ? new Date(order.createdAt).toLocaleDateString() : "..."}</p>
        </div>
        <span className="adminLiveBadge">{order?.financialStatus} · {order?.fulfillmentStatus}</span>
      </div>

      {loading && <div className="adminEmpty"><strong>Loading order details...</strong></div>}
      {error && <p className="errorMessage">{error}</p>}

      {order && (
        <>
          <div className="orderTimeline">
            {order.fulfillmentStatus === "cancelled" ? (
              <div className="timelineStep active" style={{ borderColor: "#dc3545" }}>
                <span>✕</span>
                <strong style={{ color: "#dc3545" }}>Cancelled</strong>
                {order.cancellation && <small>{new Date(order.cancellation.cancelledAt).toLocaleDateString()}</small>}
              </div>
            ) : (
              timelineSteps.map((step, index) => (
                <div key={step} className={`timelineStep${index <= currentStepIndex ? " active" : ""}`}>
                  <span>{index + 1}</span>
                  <strong>{step}</strong>
                </div>
              ))
            )}
          </div>

          <div className="checkoutGrid" style={{ marginTop: 24 }}>
            <div className="checkoutCard">
              <h3>Order summary</h3>
              <div className="checkoutTotals">
                <div><span>Amount</span><strong>{(order.amountMinor / 100).toLocaleString()} {order.currency}</strong></div>
                <div><span>Payment status</span><strong>{order.financialStatus}</strong></div>
                <div><span>Fulfillment</span><strong>{order.fulfillmentStatus}</strong></div>
                {paidPayment?.transactionId && <div><span>Transaction ID</span><strong style={{ wordBreak: "break-all" }}>{paidPayment.transactionId}</strong></div>}
              </div>

              {order.shippingAddress && (
                <div style={{ marginTop: 20 }}>
                  <p className="eyebrow">Shipping address</p>
                  <p className="fieldHint" style={{ marginTop: 8 }}>
                    {[order.shippingAddress.fullName, order.shippingAddress.line1, order.shippingAddress.line2, order.shippingAddress.city, order.shippingAddress.division, order.shippingAddress.postalCode].filter(Boolean).join(", ")}
                  </p>
                </div>
              )}
            </div>

            <div className="checkoutCard">
              <h3>Actions</h3>
              <div className="buttonRow" style={{ flexDirection: "column", alignItems: "stretch" }}>
                {!sellerView && order.fulfillmentStatus === "pending" && order.financialStatus === "unpaid" && (
                  <button className="outlineButton" type="button" onClick={() => setPendingCancel(order)} disabled={actionBusy}>
                    Cancel order
                  </button>
                )}
                {!sellerView && order.financialStatus === "paid" && order.fulfillmentStatus === "shipped" && (
                  <button className="button" type="button" onClick={markDelivered} disabled={actionBusy}>
                    Mark as delivered
                  </button>
                )}
                {!sellerView && order.financialStatus === "paid" && order.fulfillmentStatus === "delivered" && reviewExists === false && (
                  <button className="outlineButton" type="button" onClick={() => setShowReview((open) => !open)}>
                    Write a review
                  </button>
                )}
                {order.financialStatus === "paid" && (
                  <button className="outlineButton" type="button" onClick={downloadReceipt}>
                    Download receipt
                  </button>
                )}
              </div>

              {showReview && (
                <form className="dashboardForm" style={{ marginTop: 20 }} onSubmit={submitReview}>
                  <label>Rating<select name="rating" defaultValue="5" required>{[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value} star{value > 1 ? "s" : ""}</option>)}</select></label>
                  <label>Comment<textarea name="comment" rows={3} minLength={10} maxLength={1000} required placeholder="Share at least 10 characters about your experience" /></label>
                  <button className="button" type="submit" disabled={actionBusy}>Submit review</button>
                </form>
              )}

              {message && <p className="successMessage">{message}</p>}
            </div>
          </div>
        </>
      )}
      <ConfirmDialog
        open={Boolean(pendingCancel)}
        onOpenChange={(open) => { if (!open) setPendingCancel(null); }}
        title="Cancel this order?"
        description={pendingCancel ? `Order #${pendingCancel.orderNumber} will be cancelled. The listing will become available again for other buyers.` : "This order will be cancelled."}
        confirmLabel="Cancel order"
        destructive
        loading={cancelling}
        onConfirm={async () => {
          if (!pendingCancel) return;
          await cancelOrder("Buyer cancelled order");
        }}
      />
    </section>
  );
}
