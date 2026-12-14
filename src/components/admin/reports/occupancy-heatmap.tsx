import { heatLevel, type Heatmap } from "@/lib/reports/occupancy";
import { cn } from "@/lib/utils";

const LEVELS = ["bg-ink-100", "bg-green-100", "bg-green-200", "bg-green-400", "bg-green-500", "bg-green-700"] as const;

const hh = (h: number) => String(h).padStart(2, "0");

/** A7 · Ocupación por franja: weekday × hour, darker = fuller (RF-16). */
export function OccupancyHeatmap({ heatmap }: { heatmap: Heatmap }) {
  const { hours, days } = heatmap;
  if (hours.length === 0) {
    return <p className="py-6 text-center text-sm text-ink-500">No hay horarios de atención en este rango.</p>;
  }
  const cols = { gridTemplateColumns: `1.25rem repeat(${hours.length}, minmax(0, 1fr))` };
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-1" style={cols} role="table" aria-label="Ocupación por día y hora">
        <span role="columnheader" />
        {hours.map((h, i) => (
          <span key={h} role="columnheader" className="text-center text-[10px] text-ink-500">
            {i % 2 === 0 ? hh(h) : ""}
          </span>
        ))}
        {days.map((d) => (
          <div key={d.weekday} role="row" className="contents">
            <span role="rowheader" title={d.name} className="flex items-center text-xs font-semibold text-ink-700">
              {d.label}
            </span>
            {d.cells.map((c, i) => (
              <span
                key={hours[i]}
                role="cell"
                title={c.pct === null ? `${d.name} ${hh(hours[i])}:00 · cerrado` : `${d.name} ${hh(hours[i])}:00 · ${c.pct} % ocupado`}
                aria-label={c.pct === null ? `${d.name} ${hh(hours[i])}:00 cerrado` : `${d.name} ${hh(hours[i])}:00, ${c.pct} %`}
                className={cn("aspect-square rounded-[4px] sm:aspect-[5/4]", LEVELS[heatLevel(c.pct)], c.pct === null && "opacity-40")}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-1.5 text-[11px] text-ink-500" aria-hidden>
        0 %
        {LEVELS.slice(1).map((l) => (
          <span key={l} className={cn("h-2.5 w-5 rounded-sm", l)} />
        ))}
        100 %
      </div>
    </div>
  );
}
