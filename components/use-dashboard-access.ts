"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  clearSavedAccountRestriction,
  readRestrictionResponse,
  saveAccountRestriction
} from "../lib/account-restriction";

const authBaseUrl = process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "http://localhost:5000/api/auth";
const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000/api/v1";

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
export function useDashboardAccess(): { checking: boolean; accessError: boolean; user: SessionUser | null } {
  const pathname = usePathname();
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [accessError, setAccessError] = useState(false);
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
      setAccessError(false);
      return;
    }
    setChecking(true);
    setAccessError(false);

    const verifyDashboardAccess = async () => {
      try {
        const sessionResponse = await fetch(`${authBaseUrl}/get-session`, { credentials: "include", cache: "no-store" });
        const sessionBody = sessionResponse.ok
          ? await sessionResponse.json() as { user?: SessionUser | null }
          : null;
        if (!active) return;

        const sessionUser = sessionBody?.user ?? null;
        setUser(sessionUser);
        if (!sessionUser) {
          router.replace("/login");
          return;
        }

        try {
          const accessResponse = await fetch(`${apiBaseUrl}/auth/access`, { credentials: "include", cache: "no-store" });
          const accessBody: unknown = await accessResponse.json();
          if (!active) return;

          const restriction = readRestrictionResponse(accessBody);
          if (accessResponse.status === 403 && restriction) {
            saveAccountRestriction(restriction);
            router.replace("/account-restricted");
            return;
          }
          if (accessResponse.status === 401) {
            router.replace("/login");
            return;
          }
          if (!accessResponse.ok) {
            setUser(null);
            setAccessError(true);
            setChecking(false);
            return;
          }
          clearSavedAccountRestriction();
        } catch (error) {
          console.warn("Could not verify account access status", error);
          if (active) {
            setUser(null);
            setAccessError(true);
            setChecking(false);
          }
          return;
        }
        if (!active) return;

        let redirectTo: string | null = null;
        const approvedSeller = sessionUser.role === "seller" && sessionUser.sellerStatus === "approved";
        if (required === "admin" && sessionUser.role !== "admin") redirectTo = "/unauthorized";
        else if (required === "seller" && !approvedSeller) redirectTo = sessionUser.role === "admin" ? "/unauthorized" : "/dashboard/user";
        else if (required === "seller-status") {
          if (sessionUser.role === "admin") redirectTo = "/unauthorized";
          else if (approvedSeller) redirectTo = "/dashboard/seller";
          else if (sessionUser.sellerStatus !== "pending") redirectTo = "/dashboard/user";
        }
        else if (required === "buyer" && sessionUser.role === "admin") redirectTo = "/unauthorized";

        if (redirectTo) router.replace(redirectTo);
        else setChecking(false);
      } catch {
        if (!active) return;
        setChecking(false);
        router.replace("/login");
      }
    };
    void verifyDashboardAccess();

    return () => { active = false; };
  }, [pathname, router]);

  return { checking, accessError, user };
}
