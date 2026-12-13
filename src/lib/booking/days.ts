import { formatLaPaz, fromLaPazLocal, nextDateKeysLaPaz } from "@/lib/dates";

export type DayOption = {
  key: string; // "yyyy-MM-dd" in La Paz
  weekdayShort: string; // "JUE"
  dayNumber: string; // "10"
  isToday: boolean;
  isClosed: boolean;
};

/** Weekday (0 = Sunday) of a La Paz date key. */
export function weekdayOf(dateKey: string): number {
  return fromLaPazLocal(dateKey, "12:00").getUTCDay();
}

/** Today plus the next `maxAdvanceDays` days (RN-11), with closed days flagged. */
export function bookingDays(
  maxAdvanceDays: number,
  openWeekdays: ReadonlySet<number>,
  now: Date,
): DayOption[] {
  return nextDateKeysLaPaz(maxAdvanceDays, now).map((key, i) => {
    const noon = fromLaPazLocal(key, "12:00");
    return {
      key,
      weekdayShort: formatLaPaz(noon, "EEE").replace(".", "").toUpperCase(),
      dayNumber: formatLaPaz(noon, "d"),
      isToday: i === 0,
      isClosed: !openWeekdays.has(weekdayOf(key)),
    };
  });
}

/** "Viernes 11" for a date key. */
export function dayHeading(dateKey: string): string {
  const text = formatLaPaz(fromLaPazLocal(dateKey, "12:00"), "EEEE d");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "Diciembre 2026" for a date key. */
export function monthLabel(dateKey: string): string {
  const text = formatLaPaz(fromLaPazLocal(dateKey, "12:00"), "MMMM yyyy");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export type Period = "morning" | "afternoon" | "night";

export const PERIOD_LABELS: Record<Period, string> = {
  morning: "Mañana",
  afternoon: "Tarde",
  night: "Noche",
};

/** Period of a slot by its La Paz start time; night begins at settings.night_starts_at. */
export function periodOf(startIso: string, nightStartsAt = "18:00"): Period {
  const time = formatLaPaz(startIso, "HH:mm");
  if (time < "12:00") return "morning";
  if (time < nightStartsAt) return "afternoon";
  return "night";
}
