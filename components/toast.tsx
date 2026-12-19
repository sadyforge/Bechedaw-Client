"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const TOAST_STORAGE_KEY = "bechedaw-toast";
const TOAST_EVENT = "bechedaw-toast";

/** Show a toast on the current page, or queue it for the next route (`forNavigation`). */
export function showToast(message: string, options: { forNavigation?: boolean } = {}) {
  if (!message || typeof window === "undefined") return;
  window.localStorage.setItem(TOAST_STORAGE_KEY, message);
  if (!options.forNavigation) window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: message }));
}

/** Mounted once in the root layout; picks up queued toasts after navigation. */
export default function ToastHost() {
  const [toast, setToast] = useState("");
  const pathname = usePathname();

  useEffect(() => {
    const stored = window.localStorage.getItem(TOAST_STORAGE_KEY);
    if (stored) {
      window.localStorage.removeItem(TOAST_STORAGE_KEY);
      setToast(stored);
    }
    const handleToast = (event: Event) => {
      window.localStorage.removeItem(TOAST_STORAGE_KEY);
      setToast((event as CustomEvent<string>).detail);
    };
    window.addEventListener(TOAST_EVENT, handleToast);
    return () => window.removeEventListener(TOAST_EVENT, handleToast);
  }, [pathname]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;
  return <div className="toast" role="status"><span className="toastIcon">✓</span><span>{toast}</span></div>;
}
