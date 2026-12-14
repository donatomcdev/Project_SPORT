"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { createClient } from "@/lib/supabase/client";

/**
 * Re-renders the current page when bookings change, so slots and lists stay
 * current without a reload (RF-17 / PLAN Fase 6).
 *
 * - Realtime on `bookings`: staff see every change; a customer only their own
 *   (RLS), so for others' bookings we also refresh every `intervalMs` while the
 *   tab is visible and whenever it comes back to the front.
 * - Removes the channel and the timers on unmount.
 */
export function LiveRefresh({ intervalMs = 30_000 }: { intervalMs?: number }) {
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 300);
    };

    const channel = supabase.channel(`bookings-live:${crypto.randomUUID()}`);
    void (async () => {
      await supabase.realtime.setAuth();
      if (cancelled) return;
      channel.on("postgres_changes", { event: "*", schema: "public", table: "bookings" }, refresh).subscribe();
    })();

    const poll = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, intervalMs);
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      void supabase.removeChannel(channel);
    };
  }, [router, intervalMs]);

  return null;
}
