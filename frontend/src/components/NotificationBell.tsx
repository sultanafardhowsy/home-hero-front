"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import io from "socket.io-client";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/language-provider";
import { API_BASE, REALTIME_ENABLED, apiFetch, getStoredUser } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

interface AppNotification {
  _id: string;
  type: string;
  title: string;
  body?: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

const timeAgo = (iso: string) => {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
};

/**
 * Bell icon with unread count; new notifications arrive live over socket.io.
 * The navbar has separate desktop and mobile layouts, so each passes a media query
 * and only the bell for the current screen size is mounted (one connection, not two).
 */
export default function NotificationBell({ media }: { media?: string }) {
  const [active, setActive] = useState(false);
  useEffect(() => {
    if (!media) { setActive(true); return; }
    const mq = window.matchMedia(media);
    const update = () => setActive(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [media]);
  return active ? <Bell_ /> : null;
}

function Bell_() {
  const { t } = useLanguage();
  const i = useI18n();
  const router = useRouter();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<{ notifications: AppNotification[]; unreadCount: number }>("/api/notifications");
      setItems(data.notifications);
      setUnread(data.unreadCount);
    } catch {
      // Not logged in or server unavailable: keep the bell quiet.
    }
  }, []);

  useEffect(() => {
    const user = getStoredUser();
    if (!user) return;
    load();
    const socket = REALTIME_ENABLED ? io(API_BASE, { auth: { token: user.token } }) : null;
    socket?.on("notification", (n: AppNotification) => {
      setItems((prev) => [n, ...prev].slice(0, 30));
      setUnread((u) => u + 1);
    });
    // Polling: the only source without live updates, and a fallback if the socket drops.
    const timer = setInterval(load, 60_000);
    return () => {
      socket?.close();
      clearInterval(timer);
    };
  }, [load]);

  // Close when clicking outside.
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const openItem = async (n: AppNotification) => {
    setOpen(false);
    if (!n.read) {
      setItems((prev) => prev.map((x) => (x._id === n._id ? { ...x, read: true } : x)));
      setUnread((u) => Math.max(0, u - 1));
      apiFetch(`/api/notifications/${n._id}/read`, { method: "PATCH" }).catch(() => undefined);
    }
    if (n.link) router.push(n.link);
  };

  const markAll = async () => {
    setItems((prev) => prev.map((x) => ({ ...x, read: true })));
    setUnread(0);
    apiFetch("/api/notifications/read-all", { method: "PATCH" }).catch(() => undefined);
  };

  return (
    <div className="relative" ref={boxRef}>
      <Button
        variant="ghost"
        size="icon"
        className="h-9 w-9 relative"
        onClick={() => setOpen((o) => !o)}
        aria-label={t.flow.notifications}
      >
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </Button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-lg border bg-white dark:bg-slate-900 shadow-lg z-50">
          <div className="flex items-center justify-between px-4 py-2 border-b">
            <span className="text-sm font-semibold">{t.flow.notifications}</span>
            {unread > 0 && (
              <button type="button" className="text-xs text-teal-600 hover:underline" onClick={markAll}>
                {t.flow.markAllRead}
              </button>
            )}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">{t.flow.noNotifications}</p>
            ) : (
              items.map((n) => (
                <button
                  type="button"
                  key={n._id}
                  onClick={() => openItem(n)}
                  className={`w-full text-left px-4 py-3 border-b last:border-0 hover:bg-slate-50 dark:hover:bg-slate-800 ${n.read ? "" : "bg-teal-50/60 dark:bg-teal-900/20"}`}
                >
                  <div className="flex justify-between gap-2">
                    <span className={`text-sm ${n.read ? "" : "font-semibold"}`}>{i.notification(n).title}</span>
                    <span className="text-xs text-muted-foreground shrink-0">{i.bn ? i.num(timeAgo(n.createdAt)).replace(/s$/, " সে.").replace(/m$/, " মি.").replace(/h$/, " ঘ.").replace(/d$/, " দি.") : timeAgo(n.createdAt)}</span>
                  </div>
                  {n.body && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{i.notification(n).body}</p>}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
