"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const authBaseUrl = process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "http://localhost:5000/api/auth";

export type SessionUser = {
  name?: string;
  email?: string;
  image?: string | null;
  role?: "admin" | "user" | "seller";
  sellerStatus?: string;
};

type RequiredAccess = "admin" | "seller" | "seller-status" | "buyer";

/**
 * UX-only dashboard guard. The backend remains authoritative for all role and
 * ownership decisions; this only prevents showing the wrong dashboard shell.
 */
export function useDashboardAccess(): { checking: boolean; user: SessionUser | null } {
  const pathname = usePathname();
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    let active = true;
    let required: RequiredAccess | null = null;
    if (pathname.startsWith("/dashboard/admin")) required = "admin";
    else if (pathname.startsWith("/dashboard/seller/pending")) required = "seller-status";
    else if (pathname.startsWith("/dashboard/seller")) required = "seller";
    else if (pathname.startsWith("/dashboard/user")) required = "buyer";

    if (!required) {
      setChecking(false);
      return;
    }

    fetch(`${authBaseUrl}/get-session`, { credentials: "include", cache: "no-store" })
      .then((response) => response.ok ? response.json() as Promise<{ user?: SessionUser | null }> : null)
      .then((body) => {
        if (!active) return;
        const sessionUser = body?.user ?? null;
        setUser(sessionUser);

        let redirectTo: string | null = null;
        if (!sessionUser) redirectTo = "/login";
        else if (required === "admin" && sessionUser.role !== "admin") redirectTo = "/unauthorized";
        else if (required === "seller" && !(sessionUser.role === "seller" && sessionUser.sellerStatus === "approved")) redirectTo = sessionUser.role === "seller" ? "/dashboard/seller/pending" : "/unauthorized";
        else if (required === "seller-status" && sessionUser.role !== "seller") redirectTo = "/unauthorized";
        else if (required === "seller-status" && sessionUser.sellerStatus === "approved") redirectTo = "/dashboard/seller";
        else if (required === "buyer" && sessionUser.role === "admin") redirectTo = "/unauthorized";

        if (redirectTo) router.replace(redirectTo);
        else setChecking(false);
      })
      .catch(() => {
        if (!active) return;
        setChecking(false);
        router.replace("/login");
      });

    return () => { active = false; };
  }, [pathname, router]);

  return { checking, user };
}
