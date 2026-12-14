"use client";

import type { RealtimeChannel } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { clearNotificationsAction, markNotificationsReadAction } from "@/lib/actions/notifications";
import { notificationHref, type NotificationItem } from "@/lib/notifications";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/types/database";

type Row = Database["public"]["Tables"]["notifications"]["Row"];

const LIMIT = 30;

type NotificationsState = {
  staff: boolean;
  ready: boolean;
  items: NotificationItem[];
  unread: number;
  /** Live count of receipts to review (staff only; null until loaded). */
  pendingReceipts: number | null;
  markRead: (id: string) => void;
  markAllRead: () => void;
  /** Deletes the whole history; resolves to false if it failed. */
  clearAll: () => Promise<boolean>;
};

const NotificationsContext = createContext<NotificationsState | null>(null);

/** null outside a provider (e.g. public pages): the bell then renders nothing. */
export function useNotifications(): NotificationsState | null {
  return use(NotificationsContext);
}

function toItem(r: Pick<Row, "id" | "type" | "title" | "body" | "booking_id" | "created_at" | "read_at">): NotificationItem {
  return {
    id: r.id,
    type: r.type,
    title: r.title,
    body: r.body,
    bookingId: r.booking_id,
    createdAt: r.created_at,
    readAt: r.read_at,
  };
}

/**
 * Loads the user's notifications and keeps them live with one Realtime
 * channel (RF-17). Staff also get the receipts counter refreshed on every
 * change to bookings. The channel is removed when the layout unmounts.
 */
export function NotificationsProvider({ staff, children }: { staff: boolean; children: React.ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [pendingReceipts, setPendingReceipts] = useState<number | null>(null);
  const routerRef = useRef(router);

  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  useEffect(() => {
    const supabase = createClient();
    let channel: RealtimeChannel | null = null;
    let cancelled = false;
    let receiptsTimer: ReturnType<typeof setTimeout> | undefined;
    let userId: string | null = null;

    async function loadReceipts() {
      const { count } = await supabase
        .from("bookings")
        .select("id", { count: "exact", head: true })
        .eq("receipt_review", "pending_review");
      if (!cancelled && count !== null) setPendingReceipts(count);
    }

    async function loadAll() {
      if (!userId) return;
      const [list, count] = await Promise.all([
        supabase
          .from("notifications")
          .select("id, type, title, body, booking_id, created_at, read_at")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(LIMIT),
        supabase
          .from("notifications")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId)
          .is("read_at", null),
        staff ? loadReceipts() : null,
      ]);
      if (cancelled) return;
      if (list.data) setItems(list.data.map(toItem));
      if (count.count !== null) setUnread(count.count);
      setReady(true);
    }

    function onInsert(row: Row) {
      const item = toItem(row);
      setItems((prev) => (prev.some((p) => p.id === item.id) ? prev : [item, ...prev].slice(0, LIMIT)));
      if (!item.readAt) setUnread((n) => n + 1);
      const href = notificationHref(item, staff);
      toast(item.title, {
        description: item.body ?? undefined,
        action: href ? { label: "Ver", onClick: () => routerRef.current.push(href) } : undefined,
      });
      // The screen behind may show the booking that changed.
      routerRef.current.refresh();
    }

    function onUpdate(row: Row) {
      setItems((prev) => prev.map((p) => (p.id === row.id ? toItem(row) : p)));
    }

    // Events missed while the phone slept or the tab was hidden.
    function onVisible() {
      if (document.visibilityState === "visible") void loadAll();
    }

    (async () => {
      const { data } = await supabase.auth.getUser();
      if (cancelled || !data.user) return;
      userId = data.user.id;
      await supabase.realtime.setAuth();
      await loadAll();
      if (cancelled) return;

      const filter = `user_id=eq.${userId}`;
      channel = supabase
        .channel(`notifications:${userId}:${crypto.randomUUID()}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter }, (p) =>
          onInsert(p.new as Row),
        )
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "notifications", filter }, (p) =>
          onUpdate(p.new as Row),
        );
      if (staff) {
        channel.on("postgres_changes", { event: "*", schema: "public", table: "bookings" }, () => {
          clearTimeout(receiptsTimer);
          receiptsTimer = setTimeout(() => void loadReceipts(), 400);
        });
      }
      channel.subscribe();
      document.addEventListener("visibilitychange", onVisible);
    })();

    return () => {
      cancelled = true;
      clearTimeout(receiptsTimer);
      document.removeEventListener("visibilitychange", onVisible);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [staff]);

  const markRead = useCallback(
    (id: string) => {
      const target = items.find((i) => i.id === id);
      if (!target || target.readAt) return;
      const readAt = new Date().toISOString();
      setItems((prev) => prev.map((p) => (p.id === id ? { ...p, readAt } : p)));
      setUnread((n) => Math.max(0, n - 1));
      void markNotificationsReadAction([id]);
    },
    [items],
  );

  const markAllRead = useCallback(() => {
    const readAt = new Date().toISOString();
    setItems((prev) => prev.map((p) => (p.readAt ? p : { ...p, readAt })));
    setUnread(0);
    void markNotificationsReadAction().then((r) => {
      if (r.error !== null) toast.error(r.error);
    });
  }, []);

  const clearAll = useCallback(async () => {
    const r = await clearNotificationsAction();
    if (r.error !== null) {
      toast.error(r.error);
      return false;
    }
    setItems([]);
    setUnread(0);
    return true;
  }, []);

  const value = useMemo(
    () => ({ staff, ready, items, unread, pendingReceipts, markRead, markAllRead, clearAll }),
    [staff, ready, items, unread, pendingReceipts, markRead, markAllRead, clearAll],
  );

  return <NotificationsContext value={value}>{children}</NotificationsContext>;
}
