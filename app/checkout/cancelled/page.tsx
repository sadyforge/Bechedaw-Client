"use client";

import { useEffect, useState } from "react";

const authBaseUrl = process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "http://localhost:5000/api/auth";
type SessionUser = { role?: "admin" | "user" | "seller"; sellerStatus?: string };

export default function CheckoutCancelledPage() {
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    fetch(`${authBaseUrl}/get-session`, { credentials: "include", cache: "no-store" })
      .then((response) => (response.ok ? (response.json() as Promise<{ user?: SessionUser | null }>) : null))
      .then((body) => setUser(body?.user ?? null))
      .catch(() => setUser(null));
  }, []);

  const approvedSeller = user?.role === "seller" && user.sellerStatus === "approved";
  const ordersHref = approvedSeller ? "/dashboard/seller?section=purchases" : "/dashboard/user?section=orders";
  const ordersLabel = approvedSeller ? "My Purchases" : "My Orders";

  return (
    <main className="pageShell formShell">
      <header className="pageHeader"><a className="brand" href="/">Bechedaw<span>.com</span></a><a className="textButton" href="/">Home</a></header>
      <section className="formCard statusCard">
        <p className="eyebrow">Checkout cancelled</p>
        <h1 style={{ fontSize: "clamp(2rem, 4vw, 3rem)" }}>No payment was completed</h1>
        <p className="fieldHint">You were not charged. Your pending order stays reserved briefly so you can resume payment from {ordersLabel}.</p>
        <div className="buttonRow">
          <a className="button" href={ordersHref}>Go to {ordersLabel}</a>
          <a className="outlineButton" href="/browse">Back to browse</a>
        </div>
      </section>
    </main>
  );
}
