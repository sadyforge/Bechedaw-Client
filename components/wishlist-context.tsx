"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiRequest } from "../lib/api/client";
import { showToast } from "./toast";

const authBaseUrl = process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "http://localhost:5000/api/auth";

type WishlistContextValue = {
  ids: string[];
  ready: boolean;
  isSaved: (listingId: string) => boolean;
  toggle: (listingId: string) => Promise<void>;
  refresh: () => Promise<void>;
};

const WishlistContext = createContext<WishlistContextValue | null>(null);

/** Loads the signed-in user's wishlist once and keeps every heart button in sync. */
export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [ids, setIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`${authBaseUrl}/get-session`, { credentials: "include", cache: "no-store" });
      const session = response.ok ? await response.json() as { user?: { id?: string } | null } : null;
      if (!session?.user?.id) {
        setSignedIn(false);
        setIds([]);
        return;
      }
      setSignedIn(true);
      const result = await apiRequest<Array<{ _id: string }>>("/users/me/wishlist?page=1&limit=200", { auth: "required" });
      setIds(result.data.map((item) => item._id));
    } catch {
      setSignedIn(false);
      setIds([]);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const isSaved = useCallback((listingId: string) => ids.includes(listingId), [ids]);

  const toggle = useCallback(async (listingId: string) => {
    if (!signedIn) {
      showToast("Log in to save listings");
      return;
    }
    const saved = ids.includes(listingId);
    setIds((current) => saved ? current.filter((id) => id !== listingId) : [...current, listingId]);
    try {
      const path = `/users/me/wishlist/${encodeURIComponent(listingId)}`;
      if (saved) {
        await apiRequest(path, { auth: "required", method: "DELETE" });
        showToast("Removed from wishlist");
      } else {
        await apiRequest(path, { auth: "required", method: "POST" });
        showToast("Saved to wishlist");
      }
    } catch (error) {
      setIds((current) => saved ? [...current, listingId] : current.filter((id) => id !== listingId));
      showToast(error instanceof Error ? error.message : "Could not update wishlist");
    }
  }, [ids, signedIn]);

  const value = useMemo(() => ({ ids, ready, isSaved, toggle, refresh }), [ids, ready, isSaved, toggle, refresh]);
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) throw new Error("useWishlist must be used inside WishlistProvider");
  return context;
}
