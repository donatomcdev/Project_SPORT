import { differenceInCalendarDays } from "date-fns";

import { formatLaPaz, toLaPaz } from "@/lib/dates";

export type NotificationTone = "info" | "success" | "warning" | "danger" | "review";

export type NotificationItem = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  bookingId: string | null;
  createdAt: string;
  readAt: string | null;
};

/** Colour of each notification type (CLAUDE.md state colours). */
const TONES: Record<string, NotificationTone> = {
  booking_created: "info",
  booking_confirmed: "success",
  payment_approved: "success",
  account_unblocked: "success",
  receipt_uploaded: "review",
  booking_reminder: "warning",
  booking_expired: "warning",
  qr_reminder: "warning",
  booking_cancelled: "danger",
  payment_rejected: "danger",
  account_blocked: "danger",
  customer_blocked: "danger",
};

export function notificationTone(type: string): NotificationTone {
  return TONES[type] ?? "info";
}

/** Where tapping a notification goes: the booking for staff, "Mis reservas" for customers. */
export function notificationHref(item: Pick<NotificationItem, "type" | "bookingId">, staff: boolean): string | null {
  if (staff) {
    if (item.bookingId) return `/admin/reservas/${item.bookingId}`;
    if (item.type === "qr_reminder") return "/admin/configuracion";
    return item.type === "customer_blocked" ? "/admin/clientes?f=bloqueados" : null;
  }
  if (item.type === "account_blocked" || item.type === "account_unblocked") return "/perfil";
  return item.bookingId ? "/mis-reservas" : null;
}

/** "Ahora", "Hace 5 min", "Hace 2 h", "Ayer 18:30", "12 dic 09:00" (La Paz time). */
export function notificationTime(iso: string, now: Date = new Date()): string {
  const ms = now.getTime() - new Date(iso).getTime();
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return "Ahora";
  if (minutes < 60) return `Hace ${minutes} min`;
  const days = differenceInCalendarDays(toLaPaz(now), toLaPaz(iso));
  if (days === 0) return `Hace ${Math.floor(minutes / 60)} h`;
  if (days === 1) return `Ayer ${formatLaPaz(iso, "HH:mm")}`;
  return formatLaPaz(iso, "d MMM HH:mm").replace(".", "");
}
