"use client";

import { useEffect, useState } from "react";
import DashboardSubpage from "../../../../components/dashboard-subpage";
import ConfirmDialog from "../../../../components/confirm-dialog";
import { showToast } from "../../../../components/toast";

type Listing = {
  _id: string;
  title: string;
  status: string;
  priceMinor: number;
  currency?: string;
  location?: string;
  views?: number;
  createdAt?: string;
  rejectionReason?: string | null;
};

const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000/api/v1";

function formatMoney(minor: number, currency = "BDT") {
  return `${(minor / 100).toLocaleString()} ${currency}`;
}

export default function SellerListingsPage() {
  const [items, setItems] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pendingRemoval, setPendingRemoval] = useState<Listing | null>(null);
  const [removing, setRemoving] = useState(false);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${apiBaseUrl}/listings/mine`, { credentials: "include", cache: "no-store" });
      const body = await response.json() as { data?: Listing[]; message?: string };
      if (!response.ok) throw new Error(body.message || "Could not load listings");
      setItems(body.data ?? []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load listings");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function remove(id: string) {
    setMessage("");
    setRemoving(true);
    try {
      const response = await fetch(`${apiBaseUrl}/listings/${id}`, { method: "DELETE", credentials: "include" });
      const body = await response.json() as { message?: string };
      if (!response.ok) throw new Error(body.message || "Could not remove listing");
      setItems((current) => current.filter((item) => item._id !== id));
      setMessage("Listing removed.");
      showToast("Listing removed");
    } catch (removeError) {
      setMessage(removeError instanceof Error ? removeError.message : "Could not remove listing");
    } finally {
      setRemoving(false);
    }
  }

  return (
    <DashboardSubpage
      title="My listings"
      eyebrow="Seller area"
      role="Approved seller"
      links={[
        { label: "Overview", href: "/dashboard/seller" },
        { label: "Create listing", href: "/dashboard/seller/listings/create" },
        { label: "My Sales", href: "/dashboard/seller?section=sales" },
        { label: "Profile", href: "/dashboard/seller?section=profile" }
      ]}
    >
      <div className="panelHeading">
        <div>
          <p className="eyebrow">Inventory</p>
          <h2>All listings</h2>
          <p>Pending listings appear here until an admin approves them. Approved listings become visible on Browse.</p>
        </div>
        <a className="button" href="/dashboard/seller/listings/create">Create listing</a>
      </div>

      {loading && <div className="adminEmpty"><strong>Loading listings...</strong></div>}
      {error && <p className="errorMessage">{error}</p>}
      {!loading && !error && items.length === 0 && (
        <div className="emptyDashboard compact">
          <strong>No listings yet</strong>
          <p>Create your first listing. It will be saved as pending for admin approval.</p>
        </div>
      )}

      {items.length > 0 && (
        <div className="sellerApprovalList">
          {items.map((item) => (
            <article className="sellerApprovalCard" key={item._id}>
              <div>
                <strong>{item.title}</strong>
                <small>{formatMoney(item.priceMinor, item.currency)} · {item.location ?? "Location not set"} · {item.views ?? 0} views</small>
                <p>
                  Status: <span className="statusBadge">{item.status}</span>
                  {item.rejectionReason ? ` · Reason: ${item.rejectionReason}` : ""}
                </p>
              </div>
              <div className="sellerApprovalActions">
                <a className="button" href={`/dashboard/seller/listings/${item._id}/edit`}>Edit</a>
                <button className="outlineButton" type="button" disabled={item.status === "sold" || item.status === "removed"} onClick={() => setPendingRemoval(item)}>Remove</button>
              </div>
            </article>
          ))}
        </div>
      )}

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
    </DashboardSubpage>
  );
}
