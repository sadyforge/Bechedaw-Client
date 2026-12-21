"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiRequest } from "../lib/api/client";

type NotificationItem = {
  _id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
};

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" }) + " · " + date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const container = useRef<HTMLDivElement>(null);

  const refreshCount = useCallback(async () => {
    try {
      const result = await apiRequest<{ count: number }>("/notifications/unread-count", { auth: "required" });
      setUnread(result.data.count);
    } catch {
      // Bell stays hidden-count on failure; notifications are non-critical UI.
    }
  }, []);

  useEffect(() => {
    void refreshCount();
    const timer = window.setInterval(refreshCount, 60000);
    return () => window.clearInterval(timer);
  }, [refreshCount]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (container.current && !container.current.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (!next) return;
    setLoading(true);
    try {
      const result = await apiRequest<NotificationItem[]>("/notifications?limit=10", { auth: "required" });
      setItems(result.data);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  async function openItem(item: NotificationItem) {
    if (!item.isRead) {
      setItems((current) => current.map((entry) => (entry._id === item._id ? { ...entry, isRead: true } : entry)));
      setUnread((count) => Math.max(0, count - 1));
      void apiRequest(`/notifications/${item._id}/read`, { auth: "required", method: "PATCH" }).catch(() => undefined);
    }
    setOpen(false);
    if (item.link) window.location.assign(item.link);
  }

  async function markAllRead() {
    setItems((current) => current.map((entry) => ({ ...entry, isRead: true })));
    setUnread(0);
    await apiRequest("/notifications/read-all", { auth: "required", method: "PATCH" }).catch(() => undefined);
  }

  return (
    <div className="notificationBell" ref={container}>
      <button
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        className="notificationBellButton"
        onClick={() => void toggle()}
        type="button"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8" />
          <path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
        {unread > 0 && <span className="notificationBadge">{unread > 9 ? "9+" : unread}</span>}
      </button>
      {open && <div className="notificationPanel" role="dialog" aria-label="Notifications">
        <div className="notificationPanelHeader">
          <strong>Notifications</strong>
          {unread > 0 && <button className="notificationMarkAll" onClick={() => void markAllRead()} type="button">Mark all read</button>}
        </div>
        {loading && <p className="notificationEmpty">Loading…</p>}
        {!loading && items.length === 0 && <p className="notificationEmpty">No notifications yet.</p>}
        {!loading && items.map((item) => <button
          className={`notificationItem${item.isRead ? "" : " unread"}`}
          key={item._id}
          onClick={() => void openItem(item)}
          type="button"
        >
          <span className="notificationItemTitle">{item.title}</span>
          <span className="notificationItemMessage">{item.message}</span>
          <span className="notificationItemTime">{formatTime(item.createdAt)}</span>
        </button>)}
      </div>}
    </div>
  );
}
