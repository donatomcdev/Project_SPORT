export type OccupancyRow = { weekday: number; slotTime: string; totalSlots: number; bookedSlots: number };

export type HeatCell = { pct: number | null; booked: number; total: number };
export type Heatmap = {
  hours: number[]; // columns, e.g. [8, 9, …, 22]
  days: { weekday: number; label: string; name: string; cells: HeatCell[] }[]; // Monday first
  overall: number | null; // % of all open slots that were booked
  busiest: { weekday: number; hour: number; pct: number } | null;
};

const DAYS: [number, string, string][] = [
  [1, "L", "Lunes"],
  [2, "M", "Martes"],
  [3, "M", "Miércoles"],
  [4, "J", "Jueves"],
  [5, "V", "Viernes"],
  [6, "S", "Sábado"],
  [0, "D", "Domingo"],
];

export const WEEKDAY_NAMES: Record<number, string> = Object.fromEntries(DAYS.map(([d, , n]) => [d, n]));

/**
 * Groups report_occupancy's 30-min rows into one cell per weekday × hour
 * (hours without opening hours stay empty, pct = null).
 */
export function buildHeatmap(rows: OccupancyRow[]): Heatmap {
  const acc = new Map<string, { booked: number; total: number }>();
  const hoursSet = new Set<number>();
  let booked = 0;
  let total = 0;
  for (const r of rows) {
    const hour = Number(r.slotTime.slice(0, 2));
    hoursSet.add(hour);
    const k = `${r.weekday}-${hour}`;
    const cell = acc.get(k) ?? { booked: 0, total: 0 };
    cell.booked += r.bookedSlots;
    cell.total += r.totalSlots;
    acc.set(k, cell);
    booked += r.bookedSlots;
    total += r.totalSlots;
  }
  const hours = [...hoursSet].sort((a, b) => a - b);
  let busiest: Heatmap["busiest"] = null;
  const days = DAYS.map(([weekday, label, name]) => ({
    weekday,
    label,
    name,
    cells: hours.map((hour) => {
      const c = acc.get(`${weekday}-${hour}`);
      if (!c || c.total === 0) return { pct: null, booked: 0, total: 0 };
      const pct = Math.round((100 * c.booked) / c.total);
      if (c.booked > 0 && (!busiest || pct > busiest.pct)) busiest = { weekday, hour, pct };
      return { pct, booked: c.booked, total: c.total };
    }),
  }));
  return { hours, days, overall: total ? Math.round((100 * booked) / total) : null, busiest };
}

/** Five-step green scale like the design's legend (0 % … 100 %). */
export function heatLevel(pct: number | null): 0 | 1 | 2 | 3 | 4 | 5 {
  if (pct === null) return 0;
  if (pct < 20) return 1;
  if (pct < 40) return 2;
  if (pct < 60) return 3;
  if (pct < 80) return 4;
  return 5;
}
