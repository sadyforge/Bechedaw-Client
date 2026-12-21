"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { apiRequest } from "../../../lib/api/client";
import { showToast } from "../../../components/toast";

const authBaseUrl = process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "http://localhost:5000/api/auth";

type SessionUser = { role?: "admin" | "user" | "seller"; sellerStatus?: string };
type VerifyResult = {
  outcome: "confirmed" | "pending" | "refund_review";
  order: {
    _id: string;
    orderNumber: string;
    amountMinor: number;
    currency: string;
    financialStatus: string;
    fulfillmentStatus: string;
    listingSnapshot?: { title?: string };
  } | null;
  payment: { transactionId?: string | null; status: string } | null;
};

function CheckoutSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch(`${authBaseUrl}/get-session`, { credentials: "include", cache: "no-store" })
      .then((response) => (response.ok ? (response.json() as Promise<{ user?: SessionUser | null }>) : null))
      .then((body) => { if (active) setUser(body?.user ?? null); })
      .catch(() => { if (active) setUser(null); });

    if (!sessionId) {
      setError("Missing Stripe session ID.");
      setLoading(false);
      return;
    }

    apiRequest<VerifyResult>("/payments/verify-session", {
      auth: "required",
      method: "POST",
      body: JSON.stringify({ sessionId })
    })
      .then((body) => {
        if (!active) return;
        setResult(body.data);
        if (body.data.outcome === "confirmed") {
          showToast("Payment confirmed successfully");
        }
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason.message : "Could not verify payment");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [sessionId]);

  const approvedSeller = user?.role === "seller" && user.sellerStatus === "approved";
  const ordersHref = approvedSeller ? "/dashboard/seller?section=purchases" : "/dashboard/user?section=orders";
  const ordersLabel = approvedSeller ? "My Purchases" : "My Orders";

  if (loading) {
    return (
      <section className="formCard statusCard">
        <p className="eyebrow">Stripe verification</p>
        <h1 style={{ fontSize: "clamp(2rem, 4vw, 3rem)" }}>Verifying your payment...</h1>
        <p className="fieldHint">Please wait while we confirm your transaction directly with Stripe.</p>
      </section>
    );
  }

  if (error || !result?.order) {
    return (
      <section className="formCard statusCard">
        <p className="eyebrow">Payment status</p>
        <h1 style={{ fontSize: "clamp(2rem, 4vw, 3rem)" }}>Could not confirm payment</h1>
        <p className="errorMessage">{error || "We could not load your order yet."}</p>
        <div className="buttonRow">
          <a className="button" href={ordersHref}>Check {ordersLabel}</a>
          <a className="outlineButton" href="/browse">Browse listings</a>
        </div>
      </section>
    );
  }

  const { order, payment, outcome } = result;
  const detailsHref = approvedSeller ? `/dashboard/seller/purchases/${order._id}` : `/dashboard/user/orders/${order._id}`;
  const heading =
    outcome === "confirmed"
      ? "Order confirmed!"
      : outcome === "refund_review"
        ? "Payment received — under review"
        : "Payment still processing";

  return (
    <section className="formCard statusCard">
      <div className={`statusIcon${outcome === "confirmed" ? "" : " pending"}`} aria-hidden="true">
        {outcome === "confirmed" ? "✓" : "…"}
      </div>
      <p className="eyebrow">{outcome === "confirmed" ? "Payment successful" : "Payment update"}</p>
      <h1 style={{ fontSize: "clamp(2.1rem, 4.2vw, 3.2rem)" }}>{heading}</h1>
      {outcome === "confirmed" && <p className="successMessage">Your payment has been verified and the seller can now ship your item.</p>}
      {outcome === "refund_review" && <p className="errorMessage">Your payment succeeded, but the reservation expired. An admin will review and process a refund if needed.</p>}
      {outcome === "pending" && <p className="fieldHint">Stripe has not marked this payment as paid yet. Please check back in a moment.</p>}

      <div className="statusSummaryBox">
        <div className="checkoutTotals">
          <div><span>Order number</span><strong>{order.orderNumber}</strong></div>
          {order.listingSnapshot?.title && <div><span>Item</span><strong>{order.listingSnapshot.title}</strong></div>}
          <div><span>Amount</span><strong>{(order.amountMinor / 100).toLocaleString()} {order.currency}</strong></div>
          <div><span>Payment status</span><strong>{order.financialStatus}</strong></div>
          <div><span>Order status</span><strong>{order.fulfillmentStatus}</strong></div>
          {payment?.transactionId && <div><span>Transaction ID</span><strong style={{ wordBreak: "break-all" }}>{payment.transactionId}</strong></div>}
        </div>
      </div>

      <div className="buttonRow">
        <a className="button" href={detailsHref}>View order details</a>
        <a className="outlineButton" href={ordersHref}>{ordersLabel}</a>
        <a className="textButton" href="/browse">Continue browsing</a>
      </div>
    </section>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <main className="pageShell formShell">
      <header className="pageHeader"><a className="brand" href="/">Bechedaw<span>.com</span></a><a className="textButton" href="/">Home</a></header>
      <Suspense fallback={<p className="stateMessage" style={{ marginTop: 48 }}>Loading payment status...</p>}>
        <CheckoutSuccessContent />
      </Suspense>
    </main>
  );
}
