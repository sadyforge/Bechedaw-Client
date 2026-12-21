"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "../lib/api/client";
import { showToast } from "./toast";
import ConfirmDialog from "./confirm-dialog";

type AccountStatus = "active" | "banned" | "suspended";

type AdminSeller = {
  _id: string;
  name?: string;
  email?: string;
  image?: string | null;
  role: string;
  sellerStatus?: string;
  businessName?: string | null;
  isBanned?: boolean;
  banReason?: string | null;
  bannedAt?: string | null;
  suspensionUntil?: string | null;
  suspensionReason?: string | null;
  createdAt?: string;
  accountStatus: AccountStatus;
  totalListings: number;
  activeListings: number;
  totalOrdersReceived: number;
  totalRevenueMinor: number;
  pendingApplicationId?: string | null;
};

type SellerApplication = {
  _id: string;
  businessName: string;
  businessDescription: string;
  documentRef?: { storagePath?: string; originalName?: string; mimeType?: string } | null;
  status: string;
  rejectionReason?: string | null;
  createdAt: string;
  reviewedAt?: string | null;
};

type SellerListing = {
  _id: string;
  title: string;
  status: string;
  priceMinor: number;
  currency: string;
  condition?: string;
  location?: string;
  createdAt: string;
};

type SellerOrder = {
  _id: string;
  orderNumber: string;
  amountMinor: number;
  currency: string;
  fulfillmentStatus: string;
  financialStatus: string;
  createdAt: string;
  listingSnapshot?: { title?: string };
  buyerSnapshot?: { name?: string };
};

type SellerDetails = {
  user: AdminSeller & { phone?: string | null; businessDescription?: string | null };
  applications: SellerApplication[];
  listings: { total: number; byStatus: Record<string, number>; recent: SellerListing[] };
  sales: { totalOrders: number; revenueMinor: number; deliveredOrders: number; recentOrders: SellerOrder[] };
};

type Paginated<T> = { items: T[]; total: number; page: number; limit: number; totalPages: number };
type SellerAction = { seller: AdminSeller; action: "approve" | "reject" | "suspend" | "unsuspend" | "ban" | "unban" };

const STATUS_OPTIONS = [
  { value: "", label: "All sellers" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "suspended", label: "Suspended" },
  { value: "banned", label: "Banned" }
] as const;

function sellerStatusLabel(seller: AdminSeller) {
  return seller.sellerStatus || "none";
}

export default function AdminSellersPanel() {
  const [sellers, setSellers] = useState<AdminSeller[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const [selectedSellerId, setSelectedSellerId] = useState<string | null>(null);
  const [details, setDetails] = useState<SellerDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const [action, setAction] = useState<SellerAction | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionReason, setActionReason] = useState("");
  const [suspendUntil, setSuspendUntil] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError("");
      const query = new URLSearchParams({ page: String(page), limit: "20" });
      if (search.trim()) query.set("search", search.trim());
      if (statusFilter) query.set("status", statusFilter);
      apiRequest<Paginated<AdminSeller>>(`/admin/sellers?${query}`, { auth: "required", signal: controller.signal })
        .then((result) => {
          setSellers(result.data.items ?? []);
          setTotal(result.data.total);
          setTotalPages(result.data.totalPages);
        })
        .catch((reason: unknown) => {
          if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not load sellers");
        })
        .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [page, refreshKey, search, statusFilter]);

  useEffect(() => {
    if (!selectedSellerId) {
      setDetails(null);
      setDetailsError("");
      return;
    }
    const controller = new AbortController();
    setDetailsLoading(true);
    setDetailsError("");
    apiRequest<SellerDetails>(`/admin/sellers/${encodeURIComponent(selectedSellerId)}`, { auth: "required", signal: controller.signal })
      .then((result) => setDetails(result.data))
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) setDetailsError(reason instanceof Error ? reason.message : "Could not load seller details");
      })
      .finally(() => { if (!controller.signal.aborted) setDetailsLoading(false); });
    return () => controller.abort();
  }, [selectedSellerId, refreshKey]);

  function openAction(seller: AdminSeller, nextAction: SellerAction["action"]) {
    setAction({ seller, action: nextAction });
    setActionError("");
    setActionReason("");
    setSuspendUntil("");
  }

  async function confirmAction() {
    if (!action) return;
    if (action.action === "ban" && !actionReason.trim()) {
      setActionError("Enter a reason for banning this seller.");
      return;
    }
    let untilIso = "";
    if (action.action === "suspend") {
      const untilDate = new Date(suspendUntil);
      if (!suspendUntil || !Number.isFinite(untilDate.getTime()) || untilDate.getTime() <= Date.now()) {
        setActionError("Choose a future date and time for the suspension to end.");
        return;
      }
      untilIso = untilDate.toISOString();
    }
    setActionLoading(true);
    setActionError("");
    try {
      const sellerId = encodeURIComponent(action.seller._id);
      if (action.action === "approve" || action.action === "reject") {
        const applicationId = details?.applications.find((app) => app.status === "pending")?._id ?? action.seller.pendingApplicationId;
        if (!applicationId) throw new Error("No pending seller application found for this account");
        await apiRequest(`/admin/seller-applications/${encodeURIComponent(applicationId)}/${action.action}`, {
          auth: "required",
          method: "PATCH",
          body: JSON.stringify(action.action === "reject" && actionReason.trim() ? { reason: actionReason.trim() } : {})
        });
        showToast(action.action === "approve" ? "Seller application approved" : "Seller application rejected");
      } else {
        const path = action.action === "suspend" ? "suspend" : action.action === "unsuspend" ? "unsuspend" : action.action;
        await apiRequest(`/admin/users/${sellerId}/${path}`, {
          auth: "required",
          method: "PATCH",
          body: JSON.stringify(
            action.action === "suspend"
              ? { until: untilIso, ...(actionReason.trim() ? { reason: actionReason.trim() } : {}) }
              : action.action === "ban"
                ? { reason: actionReason.trim() }
                : {}
          )
        });
        showToast(
          action.action === "suspend" ? "Seller suspended"
            : action.action === "unsuspend" ? "Seller suspension cleared"
            : action.action === "ban" ? "Seller banned"
            : "Seller unbanned"
        );
      }
      setAction(null);
      setRefreshKey((value) => value + 1);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Could not update seller");
    } finally {
      setActionLoading(false);
    }
  }

  const dateLabel = (value?: string | null) => value ? new Date(value).toLocaleDateString() : "—";
  const money = (minor: number, currency = "BDT") => `${currency} ${(minor / 100).toLocaleString()}`;

  const pendingApplication = details?.applications.find((app) => app.status === "pending") ?? null;

  return <section className="adminManagement adminUsersManagement">
    <div className="adminPanelHeading">
      <div><p className="eyebrow">Administration</p><h2>Manage sellers</h2><p>Review seller applications, inspect seller performance and manage account restrictions.</p></div>
    </div>
    <div className="adminToolbar adminUsersToolbar">
      <input aria-label="Search sellers by name, email or business" placeholder="Search sellers by name, email or business" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
      <select aria-label="Filter sellers by status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}>
        {STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <span>{total} seller{total === 1 ? "" : "s"}</span>
    </div>
    {error && <p className="errorMessage" role="alert">{error}</p>}
    {loading && <div className="adminEmpty"><strong>Loading sellers...</strong></div>}
    {!loading && !error && sellers.length === 0 && <div className="adminEmpty"><strong>No sellers found</strong><p>Try a different search or status filter.</p></div>}
    {!loading && sellers.length > 0 && <div className="adminDataTable adminUsersTableWrap">
      <table className="adminUsersTable">
        <thead><tr><th>Seller / business</th><th>Seller status</th><th>Account status</th><th>Listings</th><th>Sales</th><th>Registered</th><th>Actions</th></tr></thead>
        <tbody>{sellers.map((seller) => <tr key={seller._id}>
          <td><div className="adminUserIdentity">
            {seller.image ? <img src={seller.image} alt="" /> : <span>{(seller.name || "S").slice(0, 1).toUpperCase()}</span>}
            <div><strong>{seller.businessName || seller.name || "Unnamed seller"}</strong><small>{seller.email || "No email"}{seller.businessName ? ` · ${seller.name || ""}` : ""}</small></div>
          </div></td>
          <td><span className={`adminUserStatus sellerStatus-${sellerStatusLabel(seller)}`}>{sellerStatusLabel(seller)}</span>{seller.pendingApplicationId && <small className="sellerPendingHint">Application pending</small>}</td>
          <td><span className={`adminUserStatus ${seller.accountStatus}`}>{seller.accountStatus}</span></td>
          <td>{seller.totalListings} total · {seller.activeListings} active</td>
          <td>{seller.totalOrdersReceived} orders<br /><small>{money(seller.totalRevenueMinor)}</small></td>
          <td>{dateLabel(seller.createdAt)}</td>
          <td className="adminUserActions">
            <button className="adminUserActionButton adminUserActionDetails" type="button" onClick={() => setSelectedSellerId(selectedSellerId === seller._id ? null : seller._id)}>{selectedSellerId === seller._id ? "Hide details" : "Details"}</button>
            {seller.pendingApplicationId && <>
              <button className="adminUserActionButton adminUserActionPromote" type="button" onClick={() => openAction(seller, "approve")}>Approve</button>
              <button className="adminUserActionButton adminUserActionBan" type="button" onClick={() => openAction(seller, "reject")}>Reject</button>
            </>}
            {seller.accountStatus === "banned"
              ? <button className="adminUserActionButton adminUserActionUnban" type="button" onClick={() => openAction(seller, "unban")}>Unban</button>
              : <>
                {seller.accountStatus === "suspended"
                  ? <button className="adminUserActionButton adminUserActionUnban" type="button" onClick={() => openAction(seller, "unsuspend")}>Reactivate</button>
                  : <button className="adminUserActionButton adminUserActionBan" type="button" onClick={() => openAction(seller, "suspend")}>Suspend</button>}
                <button className="adminUserActionButton adminUserActionBan" type="button" onClick={() => openAction(seller, "ban")}>Ban</button>
              </>}
          </td>
        </tr>)}</tbody>
      </table>
    </div>}
    {!loading && totalPages > 1 && <div className="adminUsersPagination">
      <span>Page {page} of {totalPages}</span>
      <div><button className="outlineButton adminUserPaginationButton" type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button><button className="outlineButton adminUserPaginationButton" type="button" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>Next</button></div>
    </div>}

    {selectedSellerId && <section className="adminUserDetailsPanel" aria-labelledby="admin-seller-details-heading">
      <div className="adminPanelHeading"><div className="adminUserDetailsHeading">
        {details?.user.image ? <img src={details.user.image} alt="" /> : <span>{(details?.user.name || "S").slice(0, 1).toUpperCase()}</span>}
        <div><p className="eyebrow">Seller details</p><h3 id="admin-seller-details-heading">{details?.user.businessName || details?.user.name || "Seller details"}</h3></div>
      </div><button className="adminUserCloseButton" type="button" onClick={() => setSelectedSellerId(null)}>Close</button></div>
      {detailsLoading && <p>Loading seller details...</p>}
      {detailsError && <p className="errorMessage" role="alert">{detailsError}</p>}
      {details && <>
        <dl className="adminUserDetailGrid">
          <div><dt>Name</dt><dd>{details.user.name || "—"}</dd></div>
          <div><dt>Email</dt><dd>{details.user.email || "—"}</dd></div>
          <div><dt>Phone</dt><dd>{details.user.phone || "—"}</dd></div>
          <div><dt>Role</dt><dd>{details.user.role}</dd></div>
          <div><dt>Seller status</dt><dd>{details.user.sellerStatus || "none"}</dd></div>
          <div><dt>Account status</dt><dd>{details.user.accountStatus}</dd></div>
          <div><dt>Business name</dt><dd>{details.user.businessName || "—"}</dd></div>
          <div><dt>Business description</dt><dd>{details.user.businessDescription || "—"}</dd></div>
          <div><dt>Registered</dt><dd>{dateLabel(details.user.createdAt)}</dd></div>
          {details.user.banReason && <div><dt>Ban reason</dt><dd>{details.user.banReason}</dd></div>}
          {details.user.suspensionReason && <div><dt>Suspension reason</dt><dd>{details.user.suspensionReason}</dd></div>}
          {details.user.suspensionUntil && <div><dt>Suspension until</dt><dd>{new Date(details.user.suspensionUntil).toLocaleString()}</dd></div>}
        </dl>

        <h4 className="sellerDetailHeading">Seller application</h4>
        {details.applications.length === 0 ? <p className="sellerDetailMuted">No seller application on record.</p> : details.applications.map((app) => <article className="sellerApprovalCard" key={app._id}>
          <div>
            <strong>{app.businessName} <small>· {app.status} · submitted {dateLabel(app.createdAt)}</small></strong>
            <p>{app.businessDescription}</p>
            {app.documentRef?.storagePath && <p className="sellerDetailMuted">Document: <a href={app.documentRef.storagePath} target="_blank" rel="noreferrer">{app.documentRef.originalName || "View document"}</a></p>}
            {app.rejectionReason && <p className="sellerDetailMuted">Rejection reason: {app.rejectionReason}</p>}
          </div>
          {app.status === "pending" && <div className="sellerApprovalActions">
            <button className="button" type="button" onClick={() => openAction(details.user, "approve")}>Approve</button>
            <button className="outlineButton" type="button" onClick={() => openAction(details.user, "reject")}>Reject</button>
          </div>}
        </article>)}

        <h4 className="sellerDetailHeading">Listings</h4>
        <div className="sellerStatChips">
          <span>Total: {details.listings.total}</span>
          {Object.entries(details.listings.byStatus).map(([status, count]) => <span key={status}>{status}: {count}</span>)}
        </div>
        {details.listings.recent.length === 0 ? <p className="sellerDetailMuted">This seller has no listings.</p> : <div className="adminUserOrderList">{details.listings.recent.map((listing) => <article key={listing._id}>
          <strong>{listing.title}<small>ID: {listing._id}</small></strong>
          <span>{listing.status} · {listing.condition || ""}</span>
          <span>{money(listing.priceMinor, listing.currency)}</span><small>{listing.location || ""} · {dateLabel(listing.createdAt)}</small>
        </article>)}</div>}

        <h4 className="sellerDetailHeading">Sales</h4>
        <div className="sellerStatChips">
          <span>Orders received: {details.sales.totalOrders}</span>
          <span>Revenue: {money(details.sales.revenueMinor)}</span>
          <span>Delivered: {details.sales.deliveredOrders}</span>
        </div>
        {details.sales.recentOrders.length === 0 ? <p className="sellerDetailMuted">No sales recorded for this seller.</p> : <div className="adminUserOrderList">{details.sales.recentOrders.map((order) => <article key={order._id}>
          <strong>{order.orderNumber}<small>{order.listingSnapshot?.title || "Order"} · Buyer: {order.buyerSnapshot?.name || "—"}</small></strong>
          <span>{order.fulfillmentStatus} · {order.financialStatus}</span>
          <span>{money(order.amountMinor, order.currency)}</span><small>{dateLabel(order.createdAt)}</small>
        </article>)}</div>}
      </>}
    </section>}

    <ConfirmDialog
      open={Boolean(action)}
      title={action?.action === "approve" ? "Approve this seller application?" : action?.action === "reject" ? "Reject this seller application?" : action?.action === "suspend" ? "Suspend this seller?" : action?.action === "unsuspend" ? "Reactivate this seller?" : action?.action === "ban" ? "Ban this seller?" : "Unban this seller?"}
      description={action?.action === "approve"
        ? "This approves the pending application and grants the account full seller access."
        : action?.action === "reject"
          ? "This rejects the pending application. The applicant can submit a new application later."
          : action?.action === "suspend"
            ? "This temporarily blocks the seller's account until the chosen date. Their listings stay listed but they cannot sign in."
            : action?.action === "unsuspend"
              ? "This clears the suspension and restores the seller's account access."
              : action?.action === "ban"
                ? "This blocks the seller account completely. You can unban the account later."
                : "This restores the seller's account access."}
      confirmLabel={action?.action === "approve" ? "Approve seller" : action?.action === "reject" ? "Reject application" : action?.action === "suspend" ? "Suspend seller" : action?.action === "unsuspend" ? "Reactivate" : action?.action === "ban" ? "Ban seller" : "Unban seller"}
      destructive={action?.action === "ban" || action?.action === "suspend" || action?.action === "reject"}
      loading={actionLoading}
      confirmDisabled={(action?.action === "ban" && !actionReason.trim()) || (action?.action === "suspend" && !suspendUntil)}
      onConfirm={() => void confirmAction()}
      onOpenChange={(open) => { if (!open && !actionLoading) setAction(null); }}
    >
      {(action?.action === "ban" || action?.action === "reject" || action?.action === "suspend") && <label className="adminUserDialogField">{action.action === "ban" ? "Ban reason (required)" : action.action === "reject" ? "Rejection reason (optional)" : "Suspension reason (optional)"}<textarea maxLength={500} value={actionReason} onChange={(event) => setActionReason(event.target.value)} /></label>}
      {action?.action === "suspend" && <label className="adminUserDialogField">Suspension ends at (required)<input type="datetime-local" value={suspendUntil} onChange={(event) => setSuspendUntil(event.target.value)} /></label>}
      {actionError && <p className="errorMessage" role="alert">{actionError}</p>}
    </ConfirmDialog>
  </section>;
}
