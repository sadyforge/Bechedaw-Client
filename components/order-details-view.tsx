"use client";

import { FormEvent, useEffect, useState } from "react";
import DashboardShell from "./dashboard-shell";
import { apiRequest } from "../lib/api/client";
import { showToast } from "./toast";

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
};

type PaymentRecord = {
  _id: string;
  status: string;
  transactionId?: string | null;
  provider: string;
  paidAt?: string | null;
  createdAt: string;
};

const timelineSteps = ["pending", "confirmed", "shipped", "delivered"] as const;

const sellerLinks = [
  { label: "My Listings", href: "/dashboard/seller?section=listings" },
  { label: "Create Listing", href: "/dashboard/seller?section=create" },
  { label: "My Sales", href: "/dashboard/seller?section=sales" },
  { label: "My Purchases", href: "/dashboard/seller?section=purchases" },
  { label: "Profile", href: "/dashboard/seller?section=profile" }
];

const buyerLinks = [
  { label: "My Orders", href: "/dashboard/user?section=orders" },
  { label: "My Reviews", href: "/dashboard/user?section=reviews" },
  { label: "Profile", href: "/dashboard/user?section=profile" }
];

export default function OrderDetailsView({ id, workspace }: { id: string; workspace: "buyer" | "seller" }) {
  const isSeller = workspace === "seller";
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [showReview, setShowReview] = useState(false);

  const loadOrder = async () => {
    setLoading(true);
    setError("");
    try {
      const [orderRes, paymentRes] = await Promise.all([
        apiRequest<OrderDetail>(`/orders/${id}`),
        apiRequest<PaymentRecord[]>(`/payments/order/${id}`).catch(() => ({ data: [] as PaymentRecord[] }))
      ]);
      setOrder(orderRes.data);
      setPayments(paymentRes.data ?? []);
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : "Order not found");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOrder();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function resumePayment() {
    if (!order) return;
    setActionBusy(true);
    setMessage("");
    try {
      const key = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? `retry-${crypto.randomUUID()}` : `retry-${Date.now()}`;
      const session = await apiRequest<{ checkoutUrl: string | null }>("/payments/checkout-session", {
        method: "POST",
        body: JSON.stringify({ orderId: order._id, idempotencyKey: key })
      });
      if (!session.data.checkoutUrl) throw new Error("Stripe did not return a checkout URL");
      window.location.assign(session.data.checkoutUrl);
    } catch (reason: unknown) {
      const text = reason instanceof Error ? reason.message : "Could not start payment";
      setMessage(text);
      showToast(text);
      setActionBusy(false);
    }
  }

  async function markDelivered() {
    if (!order) return;
    setActionBusy(true);
    setMessage("");
    try {
      const result = await apiRequest<OrderDetail>(`/orders/${order._id}/deliver`, { method: "PATCH" });
      setOrder(result.data);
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

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!order) return;
    setActionBusy(true);
    setMessage("");
    const form = new FormData(event.currentTarget);
    try {
      await apiRequest(`/reviews/orders/${order._id}/review`, {
        method: "POST",
        body: JSON.stringify({ rating: Number(form.get("rating")), comment: String(form.get("comment") ?? "").trim() })
      });
      setShowReview(false);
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
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Receipt ${order.orderNumber}</title><style>body{font-family:Arial,sans-serif;max-width:640px;margin:40px auto;color:#2e241f}h1{margin-bottom:4px}hr{border:0;border-top:1px solid #d9cbb8;margin:20px 0}.row{display:flex;justify-content:space-between;margin:8px 0}</style></head><body><h1>Bechedaw.com</h1><p>Payment Receipt</p><hr><div class="row"><span>Order Number</span><strong>${order.orderNumber}</strong></div><div class="row"><span>Item</span><strong>${order.listingSnapshot?.title ?? "Listing"}</strong></div><div class="row"><span>Seller</span><strong>${order.sellerSnapshot?.businessName || order.sellerSnapshot?.name || "Seller"}</strong></div><div class="row"><span>Amount</span><strong>${(order.amountMinor / 100).toLocaleString()} ${order.currency}</strong></div><div class="row"><span>Payment Status</span><strong>${order.financialStatus}</strong></div><div class="row"><span>Order Status</span><strong>${order.fulfillmentStatus}</strong></div>${paidPayment?.transactionId ? `<div class="row"><span>Transaction ID</span><strong>${paidPayment.transactionId}</strong></div>` : ""}<div class="row"><span>Date</span><strong>${new Date(order.createdAt).toLocaleString()}</strong></div></body></html>`;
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
    <DashboardShell
      title={isSeller ? "Purchase details" : "Order details"}
      eyebrow={isSeller ? "Seller area" : "Order tracking"}
      role={isSeller ? "Seller" : "Buyer"}
      links={isSeller ? sellerLinks : buyerLinks}
    >
      {loading && <div className="adminEmpty"><strong>Loading order details...</strong></div>}
      {error && <p className="errorMessage">{error}</p>}

      {order && (
        <section className="adminManagement">
          <div className="adminPanelHeading">
            <div>
              <p className="eyebrow">Order {order.orderNumber}</p>
              <h2>{order.listingSnapshot?.title ?? "Order"}</h2>
              <p>Seller: {order.sellerSnapshot?.businessName || order.sellerSnapshot?.name || "Seller"} · Placed {new Date(order.createdAt).toLocaleDateString()}</p>
            </div>
            <span className="adminLiveBadge">{order.financialStatus} · {order.fulfillmentStatus}</span>
          </div>

          <div className="orderTimeline">
            {timelineSteps.map((step, index) => (
              <div key={step} className={`timelineStep${index <= currentStepIndex ? " active" : ""}`}>
                <span>{index + 1}</span>
                <strong>{step}</strong>
              </div>
            ))}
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
                {order.financialStatus === "unpaid" && order.fulfillmentStatus === "pending" && (
                  <button className="button" type="button" onClick={resumePayment} disabled={actionBusy}>
                    {actionBusy ? "Redirecting to Stripe..." : "Pay now with Stripe"}
                  </button>
                )}
                {order.financialStatus === "paid" && order.fulfillmentStatus === "shipped" && (
                  <button className="button" type="button" onClick={markDelivered} disabled={actionBusy}>
                    Mark as delivered
                  </button>
                )}
                {order.financialStatus === "paid" && order.fulfillmentStatus === "delivered" && (
                  <button className="outlineButton" type="button" onClick={() => setShowReview((open) => !open)}>
                    Leave a review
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
                  <label>Rating<select name="rating" defaultValue="5">{[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value} star{value > 1 ? "s" : ""}</option>)}</select></label>
                  <label>Comment<textarea name="comment" rows={3} maxLength={1000} /></label>
                  <button className="button" type="submit" disabled={actionBusy}>Submit review</button>
                </form>
              )}

              {message && <p className="successMessage">{message}</p>}
            </div>
          </div>
        </section>
      )}
    </DashboardShell>
  );
}
