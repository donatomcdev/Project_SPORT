/** Pure helpers to present the court's settings (hours, tariffs, rules). */

export type OpeningRange = { weekday: number; openTime: string; closeTime: string };

export const WEEKDAY_NAMES = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
] as const;

/** Monday first, as people read a week in Bolivia. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

/** "08:00:00" → "08:00". */
export function hhmm(time: string): string {
  return time.slice(0, 5);
}

/** "08:00 – 12:30" (en dash, as in the designs). */
export function formatRange(open: string, close: string): string {
  return `${hhmm(open)} – ${hhmm(close)}`;
}

/** The ranges of one weekday, sorted by opening time, as "HH:mm – HH:mm". */
export function rangesForWeekday(ranges: readonly OpeningRange[], weekday: number): string[] {
  return ranges
    .filter((r) => r.weekday === weekday)
    .sort((a, b) => a.openTime.localeCompare(b.openTime))
    .map((r) => formatRange(r.openTime, r.closeTime));
}

export type ScheduleRow = { label: string; ranges: string[]; weekdays: number[] };

/**
 * Groups consecutive weekdays (Monday first) that share the same ranges:
 * "Lunes a jueves · 08:00 – 12:30, 19:00 – 23:00". A day without ranges is
 * closed and has an empty `ranges` list.
 */
export function weeklySchedule(ranges: readonly OpeningRange[]): ScheduleRow[] {
  const rows: ScheduleRow[] = [];
  for (const weekday of WEEK_ORDER) {
    const dayRanges = rangesForWeekday(ranges, weekday);
    const last = rows.at(-1);
    if (last && last.ranges.join("|") === dayRanges.join("|")) {
      last.weekdays.push(weekday);
    } else {
      rows.push({ label: "", ranges: dayRanges, weekdays: [weekday] });
    }
  }
  for (const row of rows) {
    const first = WEEKDAY_NAMES[row.weekdays[0]];
    const lastDay = WEEKDAY_NAMES[row.weekdays.at(-1)!];
    if (row.weekdays.length === 1) row.label = first;
    else if (row.weekdays.length === 2) row.label = `${first} y ${lastDay.toLowerCase()}`;
    else row.label = `${first} a ${lastDay.toLowerCase()}`;
  }
  return rows;
}

/** Earliest opening and latest closing time of the whole week, or null if always closed. */
export function weekBounds(ranges: readonly OpeningRange[]): { open: string; close: string } | null {
  if (ranges.length === 0) return null;
  const open = ranges.map((r) => hhmm(r.openTime)).sort()[0];
  const close = ranges.map((r) => hhmm(r.closeTime)).sort().at(-1)!;
  return { open, close };
}

/** Rules stored as Markdown-like lines ("- Llega 10 minutos antes.") → plain items. */
export function parseRules(text: string | null | undefined): string[] {
  if (!text) return [];
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);
}

/** "Martes y jueves" / "Todos los días" for a promotion's weekdays. */
export function formatWeekdays(weekdays: readonly number[] | null | undefined): string {
  if (!weekdays || weekdays.length === 0 || weekdays.length === 7) return "Todos los días";
  const names = WEEK_ORDER.filter((d) => weekdays.includes(d)).map((d) => WEEKDAY_NAMES[d]);
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(", ")} y ${names.at(-1)!.toLowerCase()}`;
}

/** wa.me link for a stored phone ("59169909177"), with an optional prefilled message. */
export function whatsappLink(phone: string | null | undefined, text?: string): string | null {
  const digits = phone?.replace(/\D/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/** Google Maps directions to the court. */
export function directionsLink(lat: number | null, lng: number | null): string | null {
  if (lat == null || lng == null) return null;
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

/** OpenStreetMap embed centered on the court, with a marker. */
export function osmEmbedUrl(lat: number, lng: number, delta = 0.004): string {
  const bbox = [lng - delta, lat - delta / 2, lng + delta, lat + delta / 2].join(",");
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lng}`;
}

/** "Banco: BCP\nCuenta: 1-234" → [{ label: "Banco", value: "BCP" }, …]. Lines without ":" keep an empty label. */
export function parseDetails(text: string | null | undefined): { label: string; value: string }[] {
  if (!text) return [];
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const i = line.indexOf(":");
      return i === -1 ? { label: "", value: line } : { label: line.slice(0, i).trim(), value: line.slice(i + 1).trim() };
    });
}
