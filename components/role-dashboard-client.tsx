"use client";

import { FormEvent, useEffect, useState } from "react";
import { useDashboardAccess } from "./use-dashboard-access";
import BecomeSellerForm from "./become-seller-form";
import ListingForm from "./listing-form";
import ProfileSettingsForm from "./profile-settings-form";
import ConfirmDialog from "./confirm-dialog";
import { showToast } from "./toast";

type Role = "buyer" | "seller";
type Section = "overview" | "listings" | "create" | "edit" | "sales" | "purchases" | "orders" | "reviews" | "become-seller" | "profile";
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
};
type Review = { _id: string; rating: number; comment?: string | null; status: string; createdAt: string };

type Account = { name?: string; email?: string; image?: string | null };
type Overview = {
  buyer?: { totalOrders: number; totalSpentMinor: number; wishlistCount: number };
  seller?: { listingStats?: Array<{ _id: string; count: number }>; totalOrdersReceived: number; totalRevenueMinor: number };
};

const authBaseUrl = process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "http://localhost:5000/api/auth";
const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000/api/v1";

const sellerNavigation: NavigationItem[] = [
  { id: "overview", label: "Overview", icon: "⌂" },
  { id: "listings", label: "My Listings", icon: "▧" },
  { id: "create", label: "Create Listing", icon: "+" },
  { id: "sales", label: "My Sales", icon: "≡" },
  { id: "purchases", label: "My Purchases", icon: "◇" },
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

async function loadData<T>(path: string): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, { credentials: "include", cache: "no-store" });
  const body = await response.json() as { data?: T; message?: string };
  if (!response.ok) throw new Error(body.message || "Could not load data");
  return body.data as T;
}

/** One-route dashboard: every section renders in this shell instead of opening another page. */
export default function RoleDashboardClient({ role }: { role: Role }) {
  const { checking } = useDashboardAccess();
  const isSeller = role === "seller";
  const navigation = isSeller ? sellerNavigation : buyerNavigation;
  const [section, setSection] = useState<Section>("overview");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [account, setAccount] = useState<Account>({});
  const [overview, setOverview] = useState<Overview>({});

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("section") as Section | null;
    if (requested && navigation.some((item) => item.id === requested)) setSection(requested);
    fetch(`${authBaseUrl}/get-session`, { credentials: "include", cache: "no-store" }).then((response) => response.json()).then((body) => setAccount(body.user ?? {})).catch(() => undefined);
    fetch(`${apiBaseUrl}/dashboard/overview`, { credentials: "include", cache: "no-store" }).then((response) => response.ok ? response.json() : null).then((body) => setOverview(body?.data ?? {})).catch(() => undefined);
  }, [role]); // eslint-disable-line react-hooks/exhaustive-deps

  if (checking) return <main className="stateMessage pageShell">Checking dashboard access...</main>;

  const go = (next: Section, listingId?: string) => {
    setEditingId(listingId ?? null);
    setSection(next);
    // Keep the deep link in sync without leaving the dashboard route.
    const url = new URL(window.location.href);
    url.searchParams.set("section", next);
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
          <span className="adminLiveBadge">{isSeller ? "Approved seller" : "Buyer account"}</span>
        </header>
        {section === "overview" && <OverviewPanel role={role} overview={overview} onNavigate={go} />}
        {section === "listings" && <ListingsPanel refreshKey={refreshKey} onEdit={(id) => go("edit", id)} onChanged={reload} onCreate={() => go("create")} />}
        {section === "create" && <ListingForm onCancel={() => go("listings")} onSubmitted={() => { reload(); go("listings"); }} />}
        {section === "edit" && editingId && <ListingForm listingId={editingId} onCancel={() => go("listings")} onSubmitted={() => { reload(); go("listings"); }} />}
        {section === "sales" && <SalesPanel refreshKey={refreshKey} onChanged={reload} />}
        {section === "purchases" && <OrdersPanel refreshKey={refreshKey} onChanged={reload} isSeller />}
        {section === "orders" && <OrdersPanel refreshKey={refreshKey} onChanged={reload} />}
        {section === "reviews" && <ReviewsPanel refreshKey={refreshKey} />}
        {section === "become-seller" && <BecomeSellerForm />}
        {section === "profile" && <ProfileSettingsForm seller={isSeller} />}
      </section>
    </main>
  );
}

function OverviewPanel({ role, overview, onNavigate }: { role: Role; overview: Overview; onNavigate: (section: Section) => void }) {
  const isSeller = role === "seller";
  const stats = isSeller
    ? [
        { label: "Total listings", value: overview.seller?.listingStats?.reduce((sum, item) => sum + item.count, 0) ?? 0 },
        { label: "Orders received", value: overview.seller?.totalOrdersReceived ?? 0 },
        { label: "Total revenue", value: formatMoney(overview.seller?.totalRevenueMinor ?? 0) }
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
    </>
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
      const response = await fetch(`${apiBaseUrl}/listings/${id}`, { method: "DELETE", credentials: "include" });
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
      const response = await fetch(`${apiBaseUrl}/users/me/wishlist/${encodeURIComponent(id)}`, { method: "DELETE", credentials: "include" });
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

function SalesPanel({ refreshKey, onChanged }: { refreshKey: number; onChanged: () => void }) {
  const { items, error, loading, setItems } = usePanelData<Order>("/orders/sales", refreshKey);
  const [message, setMessage] = useState("");

  async function ship(id: string) {
    try {
      const response = await fetch(`${apiBaseUrl}/orders/${id}/ship`, { method: "PATCH", credentials: "include" });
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
          <div><strong>{item.listingSnapshot?.title ?? item.orderNumber}</strong><small>{item.orderNumber} · {formatMoney(item.amountMinor)}</small><p>Payment: {item.financialStatus} · Fulfillment: {item.fulfillmentStatus}</p></div>
          <div className="sellerApprovalActions">{item.financialStatus === "paid" && item.fulfillmentStatus === "confirmed" && <button className="button" type="button" onClick={() => ship(item._id)}>Mark shipped</button>}</div>
        </article>
      ))}</div>}
      {message && <p className="successMessage">{message}</p>}
    </section>
  );
}

function OrdersPanel({ refreshKey, onChanged, isSeller = false }: { refreshKey: number; onChanged: () => void; isSeller?: boolean }) {
  const { items, error, loading, setItems } = usePanelData<Order>("/orders", refreshKey);
  const [message, setMessage] = useState("");
  const [reviewOrderId, setReviewOrderId] = useState<string | null>(null);

  async function deliver(id: string) {
    try {
      const response = await fetch(`${apiBaseUrl}/orders/${id}/deliver`, { method: "PATCH", credentials: "include" });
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
            <a className="outlineButton" href={isSeller ? `/dashboard/seller/purchases/${item._id}` : `/dashboard/user/orders/${item._id}`}>View details</a>
            {item.financialStatus === "paid" && item.fulfillmentStatus === "shipped" && <button className="button" type="button" onClick={() => deliver(item._id)}>Mark delivered</button>}
            {item.financialStatus === "paid" && item.fulfillmentStatus === "delivered" && <button className="outlineButton" type="button" onClick={() => setReviewOrderId(item._id)}>Write review</button>}
          </div>
          {reviewOrderId === item._id && <ReviewForm orderId={item._id} onDone={(text) => { setReviewOrderId(null); setMessage(text); }} />}
        </article>
      ))}</div>}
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
      const response = await fetch(`${apiBaseUrl}/reviews/orders/${orderId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ rating: Number(form.get("rating")), comment: String(form.get("comment") ?? "") })
      });
      const body = await response.json() as { message?: string };
      if (!response.ok) throw new Error(body.message || "Could not submit review");
      onDone("Review submitted");
    } catch (reviewError) {
      setError(reviewError instanceof Error ? reviewError.message : "Could not submit review");
    }
  }
  return <form className="dashboardForm" onSubmit={submit}><label>Rating<select name="rating" defaultValue="5">{[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value} star{value > 1 ? "s" : ""}</option>)}</select></label><label>Comment<textarea name="comment" rows={3} maxLength={1000} /></label>{error && <p className="errorMessage">{error}</p>}<button className="button" type="submit">Submit review</button></form>;
}

function ReviewsPanel({ refreshKey }: { refreshKey: number }) {
  const { items, error, loading } = usePanelData<Review>("/reviews/users/me", refreshKey);
  return (
    <section className="adminManagement">
      <div className="adminPanelHeading"><div><p className="eyebrow">Buyer capability</p><h2>My reviews</h2><p>Feedback you published for delivered orders.</p></div></div>
      {loading && <div className="adminEmpty"><strong>Loading reviews...</strong></div>}
      {error && <p className="errorMessage">{error}</p>}
      {!loading && !error && items.length === 0 && <EmptyState title="No reviews yet" description="Review a delivered order from My Orders to see it here." />}
      {items.length > 0 && <div className="sellerApprovalList">{items.map((item) => (
        <article className="sellerApprovalCard" key={item._id}>
          <div><strong>{item.rating} / 5 stars</strong><small>Status: {item.status}</small><p>{item.comment || "No comment"}</p></div>
        </article>
      ))}</div>}
    </section>
  );
}
