import { differenceInCalendarDays } from "date-fns";

import { toLaPaz } from "@/lib/dates";

/** A new payment QR is uploaded every Sunday and lasts one week. */
export const QR_VALID_DAYS = 7;

export type QrStatus =
  | { state: "missing" }
  | { state: "ok" | "stale"; days: number };

/** How old the payment QR is, in La Paz calendar days; stale from day 7 on. */
export function paymentQrStatus(path: string | null, updatedAt: string | null, now: Date = new Date()): QrStatus {
  if (!path) return { state: "missing" };
  if (!updatedAt) return { state: "stale", days: QR_VALID_DAYS };
  const days = differenceInCalendarDays(toLaPaz(now), toLaPaz(updatedAt));
  return { state: days >= QR_VALID_DAYS ? "stale" : "ok", days };
}

/** "Subido hoy", "Subido ayer", "Subido hace 3 días". */
export function qrAgeLabel(days: number): string {
  if (days <= 0) return "Subido hoy";
  if (days === 1) return "Subido ayer";
  return `Subido hace ${days} días`;
}
