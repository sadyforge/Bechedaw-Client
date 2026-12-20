"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const authBaseUrl = process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "http://localhost:5000/api/auth";

export default function DashboardRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    fetch(`${authBaseUrl}/get-session`, { credentials: "include", cache: "no-store" })
      .then((response) => response.json())
      .then((body: { user?: { role?: string; sellerStatus?: string } }) => {
        const user = body.user;
        if (!user) return router.replace("/login");
        if (user.role === "admin") return router.replace("/dashboard/admin");
        if (user.role === "seller" && user.sellerStatus === "approved") return router.replace("/dashboard/seller");
        if (user.sellerStatus === "pending") return router.replace("/dashboard/seller/pending");
        router.replace("/dashboard/user");
      })
      .catch(() => router.replace("/login"));
  }, [router]);
  return <main className="stateMessage pageShell">Opening your dashboard...</main>;
}
