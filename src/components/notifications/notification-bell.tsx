"use client";

import { Bell, CheckCheck, Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  notificationHref,
  notificationTime,
  notificationTone,
  type NotificationItem,
  type NotificationTone,
} from "@/lib/notifications";
import { cn } from "@/lib/utils";

import { useNotifications } from "./notifications-provider";

const DOT: Record<NotificationTone, string> = {
  info: "bg-pitch-800",
  success: "bg-state-confirmed",
  warning: "bg-state-pending",
  danger: "bg-state-noshow",
  review: "bg-state-review",
};

/**
 * Bell with the unread counter (RF-17). `tone="dark"` sits on the dark pitch
 * headers; `tone="light"` on white or grey ones.
 */
export function NotificationBell({ tone = "dark", className }: { tone?: "dark" | "light"; className?: string }) {
  const ctx = useNotifications();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [clearing, startClear] = useTransition();
  if (!ctx) return null;

  const { items, unread, ready, staff, markRead, markAllRead, clearAll } = ctx;

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) setConfirming(false);
  }

  function clear() {
    startClear(async () => {
      if (await clearAll()) setConfirming(false);
    });
  }
  const label = unread > 0 ? `Notificaciones, ${unread} sin leer` : "Notificaciones";

  function openItem(item: NotificationItem) {
    markRead(item.id);
    const href = notificationHref(item, staff);
    if (href) {
      setOpen(false);
      router.push(href);
    }
  }

  return (
    <>
      <button
        type="button"
        aria-label={label}
        onClick={() => setOpen(true)}
        className={cn(
          "relative flex size-11 shrink-0 items-center justify-center rounded-full transition-colors",
          tone === "dark" ? "bg-pitch-800 text-white hover:bg-pitch-800/70" : "bg-white text-ink-900 shadow-card hover:bg-ink-100",
          className,
        )}
      >
        <Bell className="size-5" aria-hidden />
        {unread > 0 && (
          <span
            aria-hidden
            className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-red px-1 text-[11px] leading-none font-semibold text-white ring-2 ring-white"
          >
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="top-4 flex max-h-[calc(100dvh-2rem)] -translate-y-0 flex-col gap-0 overflow-hidden p-0 sm:top-16 sm:max-w-md">
          <div className="flex items-center justify-between gap-3 border-b border-ink-100 py-2 pr-11 pl-4">
            <div className="flex flex-col">
              <DialogTitle className="text-base font-semibold text-ink-900">Notificaciones</DialogTitle>
              <DialogDescription className="text-xs text-ink-500">
                {unread > 0 ? `${unread} sin leer` : "Estás al día"}
              </DialogDescription>
            </div>
            <div className="flex items-center gap-1">
              {unread > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="flex min-h-11 items-center gap-1.5 rounded-full px-2 text-xs font-semibold text-state-confirmed hover:bg-green-50"
                >
                  <CheckCheck className="size-4" aria-hidden />
                  Marcar todas
                </button>
              )}
              {ready && items.length > 0 && (
                <button
                  type="button"
                  onClick={() => setConfirming(true)}
                  aria-label="Limpiar historial"
                  title="Limpiar historial"
                  className="flex size-11 items-center justify-center rounded-full text-ink-700 hover:bg-ink-100"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              )}
            </div>
          </div>

          {confirming && items.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-100 bg-brand-red-soft px-4 py-2">
              <span className="text-xs font-medium text-ink-900">¿Borrar todas las notificaciones?</span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  disabled={clearing}
                  className="min-h-11 rounded-full px-3 text-xs font-semibold text-ink-700 hover:bg-white/60"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={clear}
                  disabled={clearing}
                  className="flex min-h-11 items-center gap-1.5 rounded-full bg-brand-red px-4 text-xs font-semibold text-white hover:bg-brand-red-dark disabled:opacity-70"
                >
                  {clearing && <Loader2 className="size-4 animate-spin" aria-hidden />}
                  Sí, limpiar
                </button>
              </div>
            </div>
          )}

          <div className="min-h-0 flex-1 overflow-y-auto">
            {!ready ? (
              <div className="flex flex-col gap-2 p-4" aria-busy>
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-14 animate-pulse rounded-xl bg-ink-100" />
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
                <span className="flex size-12 items-center justify-center rounded-full bg-ink-100">
                  <Bell className="size-6 text-ink-500" aria-hidden />
                </span>
                <p className="text-sm font-semibold text-ink-900">Sin notificaciones</p>
                <p className="text-xs text-ink-500">Aquí verás los avisos de tus reservas.</p>
              </div>
            ) : (
              <ul className="divide-y divide-ink-100">
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => openItem(item)}
                      className={cn(
                        "flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-ink-100/60",
                        !item.readAt && "bg-green-50/60",
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", DOT[notificationTone(item.type)], item.readAt && "opacity-40")}
                      />
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className={cn("text-sm text-ink-900", !item.readAt ? "font-semibold" : "font-medium")}>
                            {item.title}
                          </span>
                          <span className="shrink-0 text-[11px] text-ink-500">{notificationTime(item.createdAt)}</span>
                        </span>
                        {item.body && <span className="text-xs leading-[1.4] text-ink-700">{item.body}</span>}
                      </span>
                      {!item.readAt && <span className="sr-only">Sin leer</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
