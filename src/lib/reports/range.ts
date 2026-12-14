import { differenceInCalendarDays, endOfMonth, format, parseISO } from "date-fns";
import { es } from "date-fns/locale";

import { shiftDateKey } from "@/lib/admin/agenda";
import { toDateKeyLaPaz } from "@/lib/dates";

export type ReportGroup = "day" | "week" | "month";
export type ReportRange = { from: string; to: string };

export const GROUP_LABELS: Record<ReportGroup, string> = { day: "Día", week: "Semana", month: "Mes" };
export const MAX_RANGE_DAYS = 366;

const KEY = /^\d{4}-\d{2}-\d{2}$/;
const isKey = (v: unknown): v is string => typeof v === "string" && KEY.test(v) && !Number.isNaN(Date.parse(v));
const noon = (key: string) => parseISO(`${key}T12:00:00`);

/** The current month in La Paz: 1st to last day. */
export function currentMonthRange(now: Date = new Date()): ReportRange {
  const today = toDateKeyLaPaz(now);
  const from = `${today.slice(0, 8)}01`;
  return { from, to: format(endOfMonth(noon(from)), "yyyy-MM-dd") };
}

/**
 * Range from the URL (?desde=&hasta=). Falls back to the current month when a
 * value is missing or invalid, swaps reversed dates and caps it to one year
 * (report_occupancy refuses more).
 */
export function parseRange(desde: unknown, hasta: unknown, now: Date = new Date()): ReportRange {
  if (!isKey(desde) || !isKey(hasta)) return currentMonthRange(now);
  const [from, to] = desde <= hasta ? [desde, hasta] : [hasta, desde];
  const tooLong = differenceInCalendarDays(noon(to), noon(from)) > MAX_RANGE_DAYS - 1;
  return { from, to: tooLong ? shiftDateKey(from, MAX_RANGE_DAYS - 1) : to };
}

export function parseGroup(value: unknown, range: ReportRange): ReportGroup {
  if (value === "day" || value === "week" || value === "month") return value;
  const days = rangeDays(range);
  return days <= 14 ? "day" : days <= 92 ? "week" : "month";
}

export function rangeDays({ from, to }: ReportRange): number {
  return differenceInCalendarDays(noon(to), noon(from)) + 1;
}

/** The same number of days right before the range, to compare against. */
export function previousRange(range: ReportRange): ReportRange {
  const days = rangeDays(range);
  return { from: shiftDateKey(range.from, -days), to: shiftDateKey(range.from, -1) };
}

/** "1 – 31 dic 2026", "28 nov – 4 dic 2026", "15 dic 2026 – 10 ene 2027". */
export function rangeLabel({ from, to }: ReportRange): string {
  const a = noon(from);
  const b = noon(to);
  const tail = format(b, "d MMM yyyy", { locale: es });
  if (from === to) return tail;
  if (from.slice(0, 4) !== to.slice(0, 4)) return `${format(a, "d MMM yyyy", { locale: es })} – ${tail}`;
  if (from.slice(0, 7) !== to.slice(0, 7)) return `${format(a, "d MMM", { locale: es })} – ${tail}`;
  return `${format(a, "d")} – ${tail}`;
}

/**
 * Label of a period that report_income returns (its first day), clipped to the
 * range: day "lun 1", week "1 – 6 dic", month "dic 2026".
 */
export function periodLabel(start: string, group: ReportGroup, range: ReportRange): string {
  if (group === "day") return format(noon(start), "EEE d", { locale: es }).replace(".", "");
  if (group === "month") return format(noon(start), "MMM yyyy", { locale: es });
  const from = start < range.from ? range.from : start;
  const endKey = shiftDateKey(start, 6);
  const to = endKey > range.to ? range.to : endKey;
  const sameMonth = from.slice(0, 7) === to.slice(0, 7);
  return sameMonth
    ? `${format(noon(from), "d")} – ${format(noon(to), "d MMM", { locale: es })}`
    : `${format(noon(from), "d MMM", { locale: es })} – ${format(noon(to), "d MMM", { locale: es })}`;
}

/** Percentage change, or null when there is nothing to compare with. */
export function percentChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}
