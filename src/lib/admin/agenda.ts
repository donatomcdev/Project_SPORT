import { addDays, format } from "date-fns";

import type { BookingStatus, ReceiptReview } from "@/lib/booking/status";
import { fromLaPazLocal, toDateKeyLaPaz } from "@/lib/dates";

export type AgendaBooking = {
  id: string;
  code: string;
  startsAt: string;
  endsAt: string;
  status: BookingStatus;
  receiptReview: ReceiptReview;
  noShow: boolean;
  source: "online" | "manual" | "recurring";
  expiresAt: string | null;
  name: string;
};

export type AgendaTone = "pending" | "confirmed" | "review" | "cancelled" | "noshow";

/** Color of a booking in the agenda (CLAUDE.md state colors). */
export function agendaTone(b: Pick<AgendaBooking, "status" | "receiptReview" | "noShow">): AgendaTone {
  if (b.status === "cancelled") return "cancelled";
  if (b.noShow) return "noshow";
  if (b.status === "pending") return "pending";
  if (b.receiptReview === "pending_review") return "review";
  return "confirmed";
}

export const TONE_LABELS: Record<AgendaTone, string> = {
  pending: "Pendiente",
  confirmed: "Confirmada",
  review: "Por revisar",
  cancelled: "Cancelada",
  noshow: "No asistió",
};

export type DayItem =
  | { kind: "booking"; start: string; end: string; booking: AgendaBooking }
  | { kind: "free"; start: string; end: string };

/**
 * Day timeline (A1 celular): bookings in order plus the free gaps inside each
 * opening range, so staff can tap a gap to create a manual booking.
 * Cancelled bookings are shown but do not occupy time.
 */
export function buildDayTimeline(
  ranges: readonly { start: string; end: string }[],
  bookings: readonly AgendaBooking[],
  minFreeMinutes = 30,
): DayItem[] {
  const items: DayItem[] = bookings.map((b) => ({ kind: "booking", start: b.startsAt, end: b.endsAt, booking: b }));
  const active = bookings
    .filter((b) => b.status !== "cancelled")
    .map((b) => [Date.parse(b.startsAt), Date.parse(b.endsAt)] as const)
    .sort((a, b) => a[0] - b[0]);

  for (const r of ranges) {
    let cursor = Date.parse(r.start);
    const end = Date.parse(r.end);
    for (const [s, e] of active) {
      if (e <= cursor || s >= end) continue;
      if (s - cursor >= minFreeMinutes * 60_000) {
        items.push({ kind: "free", start: new Date(cursor).toISOString(), end: new Date(s).toISOString() });
      }
      cursor = Math.max(cursor, e);
    }
    if (end - cursor >= minFreeMinutes * 60_000) {
      items.push({ kind: "free", start: new Date(cursor).toISOString(), end: new Date(end).toISOString() });
    }
  }

  return items.sort(
    (a, b) => Date.parse(a.start) - Date.parse(b.start) || (a.kind === "free" ? 1 : -1),
  );
}

/** Monday of the week (La Paz) containing a date key, as a date key. */
export function weekStartKey(dateKey: string): string {
  const d = fromLaPazLocal(dateKey, "12:00");
  const weekday = d.getUTCDay(); // 0 = Sunday
  const diff = weekday === 0 ? -6 : 1 - weekday;
  return format(addDays(new Date(`${dateKey}T12:00:00Z`), diff), "yyyy-MM-dd");
}

/** Seven date keys from a Monday. */
export function weekKeys(mondayKey: string): string[] {
  return Array.from({ length: 7 }, (_, i) => format(addDays(new Date(`${mondayKey}T12:00:00Z`), i), "yyyy-MM-dd"));
}

/** Shifts a date key by `days`. */
export function shiftDateKey(dateKey: string, days: number): string {
  return format(addDays(new Date(`${dateKey}T12:00:00Z`), days), "yyyy-MM-dd");
}

/** UTC instants that bound a La Paz date range [fromKey, toKey] (inclusive). */
export function rangeBounds(fromKey: string, toKey: string): { from: string; to: string } {
  return {
    from: fromLaPazLocal(fromKey, "00:00").toISOString(),
    to: fromLaPazLocal(shiftDateKey(toKey, 1), "00:00").toISOString(),
  };
}

/** Valid "yyyy-MM-dd" from a search param, or today in La Paz. */
export function parseDateKey(value: unknown, now = new Date()): string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))
    ? value
    : toDateKeyLaPaz(now);
}

type Opening = { weekday: number; openTime: string; closeTime: string };

/** Opening ranges of a La Paz day as UTC instants (a close at 00:00 means midnight). */
export function openingRangesFor(openingHours: readonly Opening[], dateKey: string): { start: string; end: string }[] {
  const weekday = new Date(`${dateKey}T12:00:00Z`).getUTCDay();
  return openingHours
    .filter((r) => r.weekday === weekday)
    .sort((a, b) => a.openTime.localeCompare(b.openTime))
    .map((r) => {
      const open = r.openTime.slice(0, 5);
      const close = r.closeTime.slice(0, 5);
      const endKey = close <= open ? shiftDateKey(dateKey, 1) : dateKey;
      return {
        start: fromLaPazLocal(dateKey, open).toISOString(),
        end: fromLaPazLocal(endKey, close).toISOString(),
      };
    });
}

/** Start times ("HH:mm") a manual booking can use on a day, every `slotMinutes`. */
export function startTimesFor(
  openingHours: readonly Opening[],
  dateKey: string,
  slotMinutes = 30,
  minMinutes = 60,
): string[] {
  const times: string[] = [];
  for (const r of openingRangesFor(openingHours, dateKey)) {
    for (let t = Date.parse(r.start); t + minMinutes * 60_000 <= Date.parse(r.end); t += slotMinutes * 60_000) {
      times.push(toLaPazTime(t));
    }
  }
  return times;
}

/** Longest booking (minutes) that fits from `time` until its range closes. */
export function maxMinutesFrom(openingHours: readonly Opening[], dateKey: string, time: string): number {
  const start = fromLaPazLocal(dateKey, time).getTime();
  const range = openingRangesFor(openingHours, dateKey).find(
    (r) => start >= Date.parse(r.start) && start < Date.parse(r.end),
  );
  return range ? (Date.parse(range.end) - start) / 60_000 : 0;
}

function toLaPazTime(ms: number): string {
  // La Paz is UTC-4 all year (no daylight saving time).
  const d = new Date(ms - 4 * 3_600_000);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
}
