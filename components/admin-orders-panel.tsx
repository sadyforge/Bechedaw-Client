"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "../lib/api/client";
import ConfirmDialog from "./confirm-dialog";
import { showToast } from "./toast";

type OrderStatus = "pending" | "confirmed" | "shipped" | "delivered" | "cancelled";
type FinancialStatus = "unpaid" | "paid" | "refunded" | "partial_refund";

type AdminOrder = {
  _id: string;
  orderNumber: string;
  buyerId: string;
  sellerId: string;
  amountMinor: number;
  currency: string;
  fulfillmentStatus: OrderStatus;
  financialStatus: FinancialStatus;
  createdAt: string;
  listingSnapshot: { title: string; images?: string[]; location?: string };
  buyerSnapshot: { name: string };
  sellerSnapshot: { name: string; businessName?: string | null };
  cancellation?: { note?: string; cancelledAt?: string } | null;
};

type OrdersPage = { orders: AdminOrder[]; total: number; page: number; limit: number; totalPages: number };
type OrderDetails = {
  order: AdminOrder & { shippingAddress?: { fullName?: string; line1?: string; line2?: string; city?: string; division?: string; postalCode?: string; country?: string } };
  buyer: { name?: string; email?: string } | null;
  seller: { name?: string; email?: string; businessName?: string | null } | null;
  listing: { title?: string; status?: string; priceMinor?: number; currency?: string; location?: string } | null;
  payment: { status?: string; method?: string | null; transactionId?: string | null; paidAt?: string | null } | null;
};
type Filters = { search: string; fulfillmentStatus: string; financialStatus: string; fromDate: string; toDate: string; page: number };

const fulfillmentStatuses: OrderStatus[] = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
const financialStatuses: FinancialStatus[] = ["unpaid", "paid", "refunded", "partial_refund"];

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

function statusTone(status: string) {
  if (["paid", "delivered", "confirmed"].includes(status)) return "success";
  if (["pending", "unpaid"].includes(status)) return "pending";
  if (["shipped", "partial_refund"].includes(status)) return "progress";
  if (["cancelled", "refunded"].includes(status)) return "attention";
  return "neutral";
}

function StatusBadge({ status }: { status: string }) {
  return <span className={`adminOrderStatusBadge ${statusTone(status)}`}>{formatStatus(status)}</span>;
}

function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function formatAmount(amountMinor: number, currency: string) {
  return `${currency} ${(amountMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatSummaryAmount(amountMinor: number, currency: string) {
  const amount = (amountMinor / 100).toLocaleString(undefined, { notation: "compact", maximumFractionDigits: 1 });
  return `${currency} ${amount}`;
}

function formatShortDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default function AdminOrdersPanel() {
  const [filters, setFilters] = useState<Filters>({ search: "", fulfillmentStatus: "", financialStatus: "", fromDate: "", toDate: "", page: 1 });
  const [searchDraft, setSearchDraft] = useState("");
  const [result, setResult] = useState<OrdersPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [details, setDetails] = useState<OrderDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");
  const [pendingCancel, setPendingCancel] = useState<AdminOrder | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (searchDraft === filters.search) return;
    const timer = window.setTimeout(() => {
      setFilters((current) => ({ ...current, search: searchDraft.trim(), page: 1 }));
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchDraft, filters.search]);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(filters.page), limit: "20" });
    if (filters.search) params.set("search", filters.search);
    if (filters.fulfillmentStatus) params.set("fulfillmentStatus", filters.fulfillmentStatus);
    if (filters.financialStatus) params.set("financialStatus", filters.financialStatus);
    if (filters.fromDate) params.set("fromDate", filters.fromDate);
    if (filters.toDate) params.set("toDate", filters.toDate);

    setLoading(true);
    setError("");
    apiRequest<OrdersPage>(`/admin/orders?${params.toString()}`, { auth: "required", signal: controller.signal })
      .then((response) => setResult(response.data))
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not load orders");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [filters]);

  function updateFilter<K extends keyof Filters>(key: K, value: Filters[K]) {
    setFilters((current) => ({ ...current, [key]: value, page: 1 }));
  }

  async function viewDetails(orderId: string) {
    setDetails(null);
    setDetailsError("");
    setDetailsLoading(true);
    try {
      const response = await apiRequest<OrderDetails>(`/admin/orders/${encodeURIComponent(orderId)}`, { auth: "required" });
      setDetails(response.data);
    } catch (reason: unknown) {
      setDetailsError(reason instanceof Error ? reason.message : "Could not load order details");
    } finally {
      setDetailsLoading(false);
    }
  }

  async function cancelOrder() {
    if (!pendingCancel || !cancelReason.trim()) return;
    setCancelling(true);
    try {
      await apiRequest<AdminOrder>(`/admin/orders/${encodeURIComponent(pendingCancel._id)}/cancel`, {
        auth: "required",
        method: "PATCH",
        body: JSON.stringify({ reason: cancelReason.trim() })
      });
      setPendingCancel(null);
      setCancelReason("");
      showToast(`Order ${pendingCancel.orderNumber} cancelled`);
      setFilters((current) => ({ ...current }));
    } catch (reason: unknown) {
      showToast(reason instanceof Error ? reason.message : "Could not cancel order");
    } finally {
      setCancelling(false);
    }
  }

  const orders = result?.orders ?? [];
  const totalPages = Math.max(1, result?.totalPages ?? 1);
  const detailOrder = details?.order;

  return (
    <section className="adminManagement adminOrdersPanel">
      <div className="adminPanelHeading">
        <div><p className="eyebrow">Order management</p><h2>Orders</h2><p>Search orders, review payment and fulfillment separately, and inspect complete order details.</p></div>
        <span className="adminLiveBadge">{result?.total ?? 0} orders</span>
      </div>
      <div className="adminToolbar adminOrdersToolbar">
        <label className="adminOrderSearch">
          <span>Search orders</span>
          <input aria-label="Search orders" placeholder="Order number, buyer, seller, or product" value={searchDraft} onChange={(event) => setSearchDraft(event.target.value)} />
        </label>
        <label className="adminOrderFilter">
          <span>Fulfillment</span>
          <select aria-label="Filter by fulfillment status" value={filters.fulfillmentStatus} onChange={(event) => updateFilter("fulfillmentStatus", event.target.value)}>
            <option value="">All statuses</option>
            {fulfillmentStatuses.map((status) => <option key={status} value={status}>{formatStatus(status)}</option>)}
          </select>
        </label>
        <label className="adminOrderFilter">
          <span>Payment</span>
          <select aria-label="Filter by financial status" value={filters.financialStatus} onChange={(event) => updateFilter("financialStatus", event.target.value)}>
            <option value="">All statuses</option>
            {financialStatuses.map((status) => <option key={status} value={status}>{formatStatus(status)}</option>)}
          </select>
        </label>
        <label className="adminDateFilter"><span>From</span><input aria-label="From date" type="date" value={filters.fromDate} max={filters.toDate || undefined} onChange={(event) => updateFilter("fromDate", event.target.value)} /></label>
        <label className="adminDateFilter"><span>To</span><input aria-label="To date" type="date" value={filters.toDate} min={filters.fromDate || undefined} onChange={(event) => updateFilter("toDate", event.target.value)} /></label>
      </div>
      {error && <p className="errorMessage" role="alert">{error}</p>}
      <div className="adminOrdersTableWrap">
        <div className="adminOrdersTable" role="table" aria-label="Admin orders">
          <div className="adminOrdersRow adminOrdersHead" role="row">
            {["Order number", "Buyer", "Seller", "Product", "Amount", "Payment status", "Fulfillment", "Created", "Actions"].map((heading) => <span role="columnheader" key={heading}>{heading}</span>)}
          </div>
          {loading && <div className="adminEmpty"><strong>Loading orders...</strong></div>}
          {!loading && !error && orders.length === 0 && <div className="adminEmpty"><strong>No orders found</strong><p>Try changing the search or filters.</p></div>}
          {!loading && orders.map((order) => (
            <div className="adminOrdersRow" role="row" key={order._id}>
              <span role="cell" data-label="Order number"><strong>{order.orderNumber}</strong></span>
              <span role="cell" data-label="Buyer">{order.buyerSnapshot?.name ?? "Unknown buyer"}</span>
              <span role="cell" data-label="Seller">{order.sellerSnapshot?.businessName || order.sellerSnapshot?.name || "Unknown seller"}</span>
              <span role="cell" data-label="Product">{order.listingSnapshot?.title ?? "Unavailable listing"}</span>
              <span role="cell" data-label="Amount" className="adminOrderAmount">{formatAmount(order.amountMinor, order.currency)}</span>
              <span role="cell" data-label="Payment"><StatusBadge status={order.financialStatus} /></span>
              <span role="cell" data-label="Fulfillment"><StatusBadge status={order.fulfillmentStatus} /></span>
              <span role="cell" data-label="Created">{formatDate(order.createdAt)}</span>
              <span role="cell" data-label="Actions" className="adminOrderActions">
                <button className="outlineButton" type="button" onClick={() => void viewDetails(order._id)}>View</button>
                {order.fulfillmentStatus !== "delivered" && order.fulfillmentStatus !== "cancelled" && (
                  <button className="adminCancelButton" type="button" onClick={() => { setPendingCancel(order); setCancelReason(""); }}>Cancel</button>
                )}
              </span>
            </div>
          ))}
        </div>
      </div>
      {!loading && result && (
        <div className="adminOrdersPagination">
          <span>Showing {result.total === 0 ? 0 : (result.page - 1) * result.limit + 1}–{Math.min(result.page * result.limit, result.total)} of {result.total}</span>
          <div>
            <button className="outlineButton" type="button" disabled={filters.page <= 1} onClick={() => setFilters((current) => ({ ...current, page: current.page - 1 }))}>Previous</button>
            <span>Page {result.page} of {totalPages}</span>
            <button className="outlineButton" type="button" disabled={filters.page >= totalPages} onClick={() => setFilters((current) => ({ ...current, page: current.page + 1 }))}>Next</button>
          </div>
        </div>
      )}

      {detailsLoading && (
        <div className="dialogOverlay" role="presentation">
          <div className="dialogContent adminOrderDetailDialog adminOrderDetailMessage" role="dialog" aria-modal="true" aria-label="Order details"><p>Loading order details...</p></div>
        </div>
      )}
      {detailsError && (
        <div className="dialogOverlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDetailsError(""); }}>
          <div className="dialogContent adminOrderDetailDialog adminOrderDetailMessage" role="dialog" aria-modal="true" aria-label="Order details">
            <p className="errorMessage" role="alert">{detailsError}</p>
            <button className="outlineButton" type="button" onClick={() => setDetailsError("")}>Close</button>
          </div>
        </div>
      )}
      {detailOrder && (
        <div className="dialogOverlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDetails(null); }}>
          <section className="dialogContent adminOrderDetailDialog" role="dialog" aria-modal="true" aria-labelledby="admin-order-detail-title">
            <header className="adminOrderDetailHeader">
              <div className="adminOrderDetailTitle">
                <p className="eyebrow">Order details</p>
                <h2 id="admin-order-detail-title">{detailOrder.orderNumber}</h2>
                <div className="adminOrderDetailBadges"><StatusBadge status={detailOrder.fulfillmentStatus} /><StatusBadge status={detailOrder.financialStatus} /></div>
              </div>
              <button className="adminOrderDetailClose" type="button" aria-label="Close order details" onClick={() => setDetails(null)}>×</button>
            </header>
            <div className="adminOrderSummary">
              <article><span>Order total</span><strong>{formatSummaryAmount(detailOrder.amountMinor, detailOrder.currency)}</strong></article>
              <article><span>Payment</span><StatusBadge status={detailOrder.financialStatus} /></article>
              <article><span>Fulfillment</span><StatusBadge status={detailOrder.fulfillmentStatus} /></article>
              <article><span>Placed</span><strong>{formatShortDate(detailOrder.createdAt)}</strong></article>
            </div>
            <div className="adminOrderDetailGrid">
              <article className="adminOrderInfoCard">
                <h3><span>01</span>Buyer</h3>
                <dl><div><dt>Name</dt><dd>{details?.buyer?.name ?? detailOrder.buyerSnapshot?.name ?? "Unknown"}</dd></div><div><dt>Email</dt><dd>{details?.buyer?.email ?? "—"}</dd></div></dl>
              </article>
              <article className="adminOrderInfoCard">
                <h3><span>02</span>Seller</h3>
                <dl><div><dt>Business</dt><dd>{details?.seller?.businessName || details?.seller?.name || detailOrder.sellerSnapshot?.businessName || detailOrder.sellerSnapshot?.name || "Unknown"}</dd></div><div><dt>Email</dt><dd>{details?.seller?.email ?? "—"}</dd></div></dl>
              </article>
              <article className="adminOrderInfoCard">
                <h3><span>03</span>Product</h3>
                <dl><div><dt>Listing</dt><dd>{detailOrder.listingSnapshot?.title ?? details?.listing?.title ?? "Unavailable listing"}</dd></div><div><dt>Listing status</dt><dd>{details?.listing?.status ?? "Historical snapshot"}</dd></div><div><dt>Location</dt><dd>{details?.listing?.location ?? detailOrder.listingSnapshot?.location ?? "—"}</dd></div></dl>
              </article>
              <article className="adminOrderInfoCard">
                <h3><span>04</span>Payment</h3>
                <dl><div><dt>Payment status</dt><dd>{details?.payment?.status ? formatStatus(details.payment.status) : "No payment record"}</dd></div><div><dt>Method</dt><dd>{details?.payment?.method ?? "—"}</dd></div><div><dt>Transaction</dt><dd>{details?.payment?.transactionId ?? "—"}</dd></div><div><dt>Paid at</dt><dd>{formatDate(details?.payment?.paidAt)}</dd></div></dl>
              </article>
              <article className="adminOrderInfoCard">
                <h3><span>05</span>Shipping</h3>
                <p className="adminOrderAddress">{[detailOrder.shippingAddress?.fullName, detailOrder.shippingAddress?.line1, detailOrder.shippingAddress?.line2, detailOrder.shippingAddress?.city, detailOrder.shippingAddress?.division, detailOrder.shippingAddress?.postalCode, detailOrder.shippingAddress?.country].filter(Boolean).join(", ") || "No shipping address recorded"}</p>
              </article>
              <article className="adminOrderInfoCard">
                <h3><span>06</span>Cancellation</h3>
                {detailOrder.cancellation
                  ? <dl><div><dt>Reason</dt><dd>{detailOrder.cancellation.note ?? "—"}</dd></div><div><dt>Cancelled</dt><dd>{formatDate(detailOrder.cancellation.cancelledAt)}</dd></div></dl>
                  : <p className="adminOrderAddress">No cancellation recorded.</p>}
              </article>
            </div>
          </section>
        </div>
      )}
      <ConfirmDialog
        open={Boolean(pendingCancel)}
        title={`Cancel ${pendingCancel?.orderNumber ?? "order"}?`}
        description="This action updates the order's fulfillment state. Paid orders remain paid and may require a separate refund review."
        confirmLabel="Cancel order"
        destructive
        loading={cancelling}
        confirmDisabled={!cancelReason.trim() || cancelReason.length > 500}
        onConfirm={() => void cancelOrder()}
        onOpenChange={(open) => { if (!open && !cancelling) setPendingCancel(null); }}
      >
        <label className="adminCancelReason">
          Reason (required)
          <textarea maxLength={500} required rows={4} value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} placeholder="Enter why this order is being cancelled" />
        </label>
      </ConfirmDialog>
    </section>
  );
}
