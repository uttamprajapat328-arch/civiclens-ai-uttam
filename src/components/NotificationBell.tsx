"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Bell, Check } from "lucide-react";
import type { NotificationRecord } from "@/lib/types";
import { useAuth } from "./AuthProvider";

export function NotificationBell({
  variant = "light",
  isAdminView = false,
}: {
  variant?: "light" | "dark";
  isAdminView?: boolean;
}) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationRecord[]>([]);

  const loadNotifications = useCallback(async () => {
    if (!user) {
      setItems([]);
      return;
    }
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        notifications?: NotificationRecord[];
      };
      setItems(data.notifications ?? []);
    } catch {
      // Non-blocking UI badge.
    }
  }, [user]);

  useEffect(() => {
    loadNotifications();
    if (!user) return;
    const timer = setInterval(loadNotifications, 30000);
    return () => clearInterval(timer);
  }, [user, loadNotifications]);

  if (!user) return null;

  const unreadCount = items.filter((n) => !n.readAt).length;

  const markRead = async (id: string) => {
    try {
      const res = await fetch(`/api/notifications/${id}/read`, {
        method: "PATCH",
      });
      if (res.ok) {
        setItems((prev) =>
          prev.map((n) =>
            n.id === id ? { ...n, readAt: new Date().toISOString() } : n
          )
        );
      }
    } catch {
      // Ignore error in dropdown.
    }
  };

  const buttonClass =
    variant === "dark"
      ? "relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-blue-700 bg-blue-900/60 text-white hover:bg-blue-800"
      : "relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50";

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((prev) => !prev);
          if (!open) loadNotifications();
        }}
        className={buttonClass}
        aria-label="In-app notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2.5">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-700">
              In-App Notifications
            </span>
            <span className="text-[11px] text-slate-500">
              {unreadCount} unread
            </span>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {items.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-slate-500">
                No notifications yet.
              </p>
            ) : (
              items.map((n) => (
                <div
                  key={n.id}
                  className={`px-4 py-3 text-xs ${
                    n.readAt ? "bg-white" : "bg-blue-50/60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={
                        isAdminView || user.role === "admin"
                          ? `/admin/complaints/${n.complaintId}`
                          : `/complaints/${n.complaintId}`
                      }
                      onClick={() => {
                        setOpen(false);
                        if (!n.readAt) markRead(n.id);
                      }}
                      className="font-semibold text-blue-800 hover:underline"
                    >
                      {n.title}
                    </Link>
                    {!n.readAt && (
                      <button
                        type="button"
                        onClick={() => markRead(n.id)}
                        className="shrink-0 rounded p-0.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900"
                        aria-label="Mark notification as read"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="mt-1 leading-relaxed text-slate-600">
                    {n.message}
                  </p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
