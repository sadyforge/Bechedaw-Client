"use client";

import { FormEvent, use, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "../../../lib/api/client";
import { showToast } from "../../../components/toast";

const authBaseUrl = process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "http://localhost:5000/api/auth";

type SessionUser = { id?: string; name?: string; email?: string; role?: "admin" | "user" | "seller" };
type Listing = {
  _id: string;
  title: string;
  description: string;
  priceMinor: number;
  currency: string;
  condition: string;
  location: string;
  status: string;
  sellerId: string;
  images: string[];
};
type CheckoutIntentResponse = { order: { _id: string; orderNumber: string }; payment: { _id: string }; reused: boolean };
type CheckoutSessionResponse = { sessionId: string; checkoutUrl: string | null; orderId: string; paymentId: string };

function createIdempotencyKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `bd-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export default function CheckoutPage({ params }: { params: Promise<{ listingId: string }> }) {
  const { listingId } = use(params);
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [stepLabel, setStepLabel] = useState("");
  const idempotencyKeyRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`${authBaseUrl}/get-session`, { credentials: "include", cache: "no-store" })
        .then((response) => (response.ok ? (response.json() as Promise<{ user?: SessionUser | null }>) : null))
        .then((body) => body?.user ?? null)
        .catch(() => null),
      apiRequest<Listing>(`/listings/${listingId}`).then((result) => result.data)
    ])
      .then(([sessionUser, loadedListing]) => {
        if (!active) return;
        if (!sessionUser) {
          router.replace(`/login`);
          return;
        }
        setUser(sessionUser);
        setListing(loadedListing);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason.message : "Could not load checkout details");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [listingId, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!listing) return;
    setSubmitting(true);
    setSubmitError("");
    setStepLabel("Reserving item...");
    const form = new FormData(event.currentTarget);

    if (!idempotencyKeyRef.current) idempotencyKeyRef.current = createIdempotencyKey();
    const orderKey = idempotencyKeyRef.current;

    try {
      const shippingAddress = {
        fullName: String(form.get("fullName") ?? "").trim() || undefined,
        line1: String(form.get("line1") ?? "").trim(),
        line2: String(form.get("line2") ?? "").trim() || undefined,
        city: String(form.get("city") ?? "").trim(),
        division: String(form.get("division") ?? "").trim() || undefined,
        postalCode: String(form.get("postalCode") ?? "").trim() || undefined,
        country: "BD"
      };

      const intent = await apiRequest<CheckoutIntentResponse>("/orders/checkout", {
        auth: "required",
        method: "POST",
        body: JSON.stringify({ listingId: listing._id, shippingAddress, idempotencyKey: orderKey })
      });

      setStepLabel("Redirecting to Stripe...");
      const session = await apiRequest<CheckoutSessionResponse>("/payments/checkout-session", {
        auth: "required",
        method: "POST",
        body: JSON.stringify({ orderId: intent.data.order._id, idempotencyKey: `session-${orderKey}` })
      });

      if (!session.data.checkoutUrl) throw new Error("Stripe did not return a checkout URL");
      window.location.assign(session.data.checkoutUrl);
    } catch (reason: unknown) {
      const message = reason instanceof Error ? reason.message : "Could not start checkout";
      setSubmitError(message);
      showToast(message);
      setSubmitting(false);
      setStepLabel("");
    }
  }

  if (loading) {
    return (
      <main className="pageShell">
        <header className="pageHeader"><a className="brand" href="/">Bechedaw<span>.com</span></a><a className="textButton" href={`/listings/${listingId}`}>Back to listing</a></header>
        <p className="stateMessage" style={{ marginTop: 48 }}>Preparing secure checkout...</p>
      </main>
    );
  }

  if (error || !listing || !user) {
    return (
      <main className="pageShell">
        <header className="pageHeader"><a className="brand" href="/">Bechedaw<span>.com</span></a><a className="textButton" href="/browse">Browse listings</a></header>
        <p className="stateMessage errorMessage" style={{ marginTop: 48 }}>{error || "Checkout is unavailable."}</p>
      </main>
    );
  }

  const isAdmin = user.role === "admin";
  const isOwner = Boolean(user.id && listing.sellerId && String(user.id).trim() === String(listing.sellerId).trim());
  const isUnavailable = listing.status !== "active";

  return (
    <main className="pageShell">
      <header className="pageHeader">
        <a className="brand" href="/">Bechedaw<span>.com</span></a>
        <a className="textButton" href={`/listings/${listing._id}`}>Back to listing</a>
      </header>

      <section className="pageIntro" style={{ marginTop: 48, marginBottom: 28 }}>
        <p className="eyebrow">Secure checkout</p>
        <h1 style={{ fontSize: "clamp(2.2rem, 4.5vw, 3.8rem)" }}>Confirm shipping details</h1>
        <p>Your item is reserved for 15 minutes while you complete payment via Stripe.</p>
      </section>

      <div className="checkoutGrid">
        <section className="checkoutCard">
          <h2>Shipping address</h2>
          {isAdmin && <p className="errorMessage">Admin accounts cannot place buyer orders.</p>}
          {isOwner && <p className="errorMessage">You cannot purchase your own listing.</p>}
          {isUnavailable && <p className="errorMessage">This listing is no longer available for purchase.</p>}

          <form className="dashboardForm checkoutForm" onSubmit={handleSubmit}>
            <label>
              Full name
              <input name="fullName" defaultValue={user.name ?? ""} maxLength={100} placeholder="Recipient full name" required />
            </label>
            <label>
              Address line 1
              <input name="line1" maxLength={160} placeholder="House, road, area" required />
            </label>
            <label>
              Address line 2 (optional)
              <input name="line2" maxLength={160} placeholder="Apartment, floor, landmark" />
            </label>
            <div className="checkoutRow">
              <label>
                City
                <input name="city" maxLength={80} placeholder="e.g. Dhaka" required />
              </label>
              <label>
                Division (optional)
                <input name="division" maxLength={80} placeholder="e.g. Dhaka" />
              </label>
            </div>
            <label>
              Postal code (optional)
              <input name="postalCode" maxLength={20} placeholder="e.g. 1207" />
            </label>
            <p className="fieldHint">Final price is always verified from the database on the server before payment.</p>
            {submitError && <p className="errorMessage">{submitError}</p>}
            <button
              className="button submitButton"
              type="submit"
              disabled={submitting || isAdmin || isOwner || isUnavailable}
            >
              {submitting ? stepLabel || "Processing..." : `Pay ${(listing.priceMinor / 100).toLocaleString()} ${listing.currency} with Stripe`}
            </button>
          </form>
        </section>

        <aside className="checkoutCard checkoutSummary">
          <p className="eyebrow">Order summary</p>
          <div className="checkoutItem">
            <div className="checkoutThumb">
              {listing.images[0] ? <img src={listing.images[0]} alt={listing.title} /> : <span>Bechedaw</span>}
            </div>
            <div>
              <span className="condition">{listing.condition}</span>
              <h3>{listing.title}</h3>
              <small>{listing.location}</small>
            </div>
          </div>
          <div className="checkoutTotals">
            <div><span>Item price</span><strong>{(listing.priceMinor / 100).toLocaleString()} {listing.currency}</strong></div>
            <div><span>Payment method</span><strong>Stripe Checkout</strong></div>
            <div className="checkoutTotalRow"><span>Total due</span><strong>{(listing.priceMinor / 100).toLocaleString()} {listing.currency}</strong></div>
          </div>
          <p className="fieldHint" style={{ marginTop: 18 }}>Protected server-side verification: your order is marked paid only after Stripe confirms the transaction.</p>
        </aside>
      </div>
    </main>
  );
}
