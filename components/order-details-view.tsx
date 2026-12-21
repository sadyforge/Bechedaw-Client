"use client";

import { FormEvent, useEffect, useState } from "react";
import DashboardShell from "./dashboard-shell";
import { apiRequest } from "../lib/api/client";
import { showToast } from "./toast";
import ConfirmDialog from "./confirm-dialog";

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
type OwnReview = { orderId: string };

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
  const [reviewExists, setReviewExists] = useState<boolean | null>(null);
  const [pendingCancel, setPendingCancel] = useState<OrderDetail | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = async () => {
    setLoading(true);
    setError("");
    try {
      const [orderRes, paymentRes] = await Promise.all([
        apiRequest<OrderDetail>(`/orders/${id}`, { auth: "required" }),
        apiRequest<PaymentRecord[]>(`/payments/order/${id}`, { auth: "required" }).catch(() => ({ data: [] as PaymentRecord[] })),
        apiRequest<OwnReview[]>("/users/me/reviews", { auth: "required" })
          .then((result) => { setReviewExists(result.data.some((review) => String(review.orderId) === id)); return null; })
          .catch(() => { setReviewExists(null); return null; })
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
        auth: "required",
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
      const result = await apiRequest<OrderDetail>(`/orders/${order._id}/deliver`, { auth: "required", method: "PATCH" });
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
      await apiRequest(`/orders/${order._id}/review`, {
        auth: "required",
        method: "POST",
        body: JSON.stringify({ rating: Number(form.get("rating")), comment: String(form.get("comment") ?? "").trim() })
      });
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

  async function cancelOrder(reason: string) {
    if (!pendingCancel) return;
    setCancelling(true);
    setMessage("");
    try {
      const result = await apiRequest<OrderDetail>(`/orders/${pendingCancel._id}/cancel`, {
        auth: "required",
        method: "PATCH",
        body: JSON.stringify({ reason })
      });
      setOrder(result.data);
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
                {order.financialStatus === "unpaid" && order.fulfillmentStatus === "pending" && (
                  <>
                    <button className="button" type="button" onClick={resumePayment} disabled={actionBusy}>
                      {actionBusy ? "Redirecting to Stripe..." : "Pay now with Stripe"}
                    </button>
                    <button className="outlineButton" type="button" onClick={() => setPendingCancel(order)} disabled={actionBusy}>
                      Cancel order
                    </button>
                  </>
                )}
                {order.financialStatus === "paid" && order.fulfillmentStatus === "shipped" && (
                  <button className="button" type="button" onClick={markDelivered} disabled={actionBusy}>
                    Mark as delivered
                  </button>
                )}
                {order.financialStatus === "paid" && order.fulfillmentStatus === "delivered" && reviewExists === false && (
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
        </section>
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
    </DashboardShell>
  );
}
