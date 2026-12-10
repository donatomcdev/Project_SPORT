import { TZDate } from "@date-fns/tz";
import { addDays, format } from "date-fns";
import { es } from "date-fns/locale";

/** Business time zone. Never use the browser's time zone for logic. */
export const TIME_ZONE = "America/La_Paz";

/** Returns the given instant as a Date that reads/formats in La Paz time. */
export function toLaPaz(date: Date | string | number): TZDate {
  return new TZDate(new Date(date).getTime(), TIME_ZONE);
}

/** Current instant in La Paz time. */
export function nowLaPaz(): TZDate {
  return TZDate.tz(TIME_ZONE);
}

/** Formats an instant in La Paz time, in Spanish. Default: "10/12/2026 18:30". */
export function formatLaPaz(
  date: Date | string | number,
  pattern = "dd/MM/yyyy HH:mm",
): string {
  return format(toLaPaz(date), pattern, { locale: es });
}

/** "HH:mm" in La Paz time. */
export function formatTimeLaPaz(date: Date | string | number): string {
  return formatLaPaz(date, "HH:mm");
}

/** Calendar date ("yyyy-MM-dd") of an instant in La Paz, e.g. for get_availability(p_date). */
export function toDateKeyLaPaz(date: Date | string | number = Date.now()): string {
  return formatLaPaz(date, "yyyy-MM-dd");
}

/**
 * Builds the real instant (UTC) for a La Paz wall-clock date and time.
 * fromLaPazLocal("2026-12-10", "19:00") → 2026-12-10T23:00:00.000Z
 */
export function fromLaPazLocal(dateKey: string, time = "00:00"): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  return new Date(new TZDate(y, m - 1, d, hh, mm, 0, TIME_ZONE).getTime());
}

/** Date keys for today (La Paz) plus the next `days` days. */
export function nextDateKeysLaPaz(days: number, from: Date = new Date()): string[] {
  const start = toLaPaz(from);
  return Array.from({ length: days + 1 }, (_, i) =>
    format(addDays(start, i), "yyyy-MM-dd"),
  );
}
