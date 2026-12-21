"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const authBaseUrl = process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "http://localhost:5000/api/auth";

type SessionUser = { role?: "admin" | "user" | "seller"; sellerStatus?: string };

function dashboardHrefFor(user: SessionUser): string {
  if (user.role === "admin") return "/dashboard/admin";
  if (user.role === "seller" && user.sellerStatus === "approved") return "/dashboard/seller";
  if (user.sellerStatus === "pending") return "/dashboard/seller/pending";
  return "/dashboard/user";
}

export default function UnauthorizedClient() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    fetch(`${authBaseUrl}/get-session`, { credentials: "include", cache: "no-store" })
      .then((response) => (response.ok ? (response.json() as Promise<{ user?: SessionUser | null }>) : null))
      .then((body) => setUser(body?.user ?? null))
      .catch(() => setUser(null))
      .finally(() => setChecked(true));
  }, []);

  return (
    <main className="unauthorizedPage">
      <a className="brand" href="/">Bechedaw<span>.com</span></a>
      <section className="unauthorizedCard" aria-labelledby="unauthorized-title">
        <div className="unauthorizedIcon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4" y="10" width="16" height="11" rx="2" />
            <path d="M8 10V7a4 4 0 0 1 8 0v3" />
            <circle cx="12" cy="15.5" r="1.4" fill="currentColor" stroke="none" />
          </svg>
        </div>
        <p className="unauthorizedCode" aria-hidden="true">403</p>
        <p className="eyebrow">Access denied</p>
        <h1 id="unauthorized-title">Access Denied</h1>
        <p className="unauthorizedDescription">You don&apos;t have permission to access this page. Please contact the administrator if you believe this is a mistake.</p>
        <div className="unauthorizedActions">
          <Link className="button" href="/">Go to Homepage</Link>
          <button className="outlineButton" type="button" onClick={() => router.back()}>Go Back</button>
          {checked && user && <Link className="outlineButton" href={dashboardHrefFor(user)}>Go to Dashboard</Link>}
        </div>
        {!checked && <p className="unauthorizedMuted">Checking your account...</p>}
        {checked && !user && <p className="unauthorizedMuted">Sign in with an account that has access, or return to the marketplace.</p>}
      </section>
    </main>
  );
}
