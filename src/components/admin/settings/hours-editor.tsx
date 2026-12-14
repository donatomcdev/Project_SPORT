"use client";

import { Copy, Plus, X } from "lucide-react";
import { useState } from "react";

import { saveOpeningHours } from "@/lib/actions/settings";
import type { OpeningRange } from "@/lib/court";
import { cn } from "@/lib/utils";

import { SaveButton, SettingsCard, Switch, TimeSelect, useSave, WEEKDAYS_MON_FIRST } from "./ui";

type Range = { open: string; close: string };
type Day = { enabled: boolean; ranges: Range[] };

function initial(hours: OpeningRange[]): Record<number, Day> {
  const days: Record<number, Day> = {};
  for (const [w] of WEEKDAYS_MON_FIRST) {
    const ranges = hours
      .filter((h) => h.weekday === w)
      .sort((a, b) => a.openTime.localeCompare(b.openTime))
      .map((h) => ({ open: h.openTime.slice(0, 5), close: h.closeTime.slice(0, 5) }));
    days[w] = { enabled: ranges.length > 0, ranges: ranges.length ? ranges : [{ open: "08:00", close: "23:00" }] };
  }
  return days;
}

function rangeLabel(r: Range, index: number, total: number): string {
  if (total === 1) return "Corrido";
  if (r.open < "12:00") return "Mañana";
  if (r.open < "18:00") return index === 0 ? "Mañana" : "Tarde";
  return "Noche";
}

/** A6 · Horarios (RN-03): one or more ranges per weekday, a day without ranges is closed. */
export function HoursEditor({ hours }: { hours: OpeningRange[] }) {
  const [days, setDays] = useState(() => initial(hours));
  const { busy, save } = useSave();

  const update = (w: number, fn: (d: Day) => Day) => setDays((prev) => ({ ...prev, [w]: fn(prev[w]) }));

  function copyMonday() {
    setDays((prev) => {
      const next = { ...prev };
      for (const [w] of WEEKDAYS_MON_FIRST) if (w !== 1) next[w] = { enabled: prev[1].enabled, ranges: prev[1].ranges.map((r) => ({ ...r })) };
      return next;
    });
  }

  function submit() {
    const ranges = WEEKDAYS_MON_FIRST.flatMap(([w]) =>
      days[w].enabled ? days[w].ranges.map((r) => ({ weekday: w, openTime: r.open, closeTime: r.close })) : [],
    );
    save(() => saveOpeningHours(ranges), "Horarios guardados.");
  }

  return (
    <>
      <SettingsCard
        title="Horario de atención"
        subtitle="Cada día puede tener una o varias franjas. Entre franjas la cancha no atiende y no se puede reservar."
      >
        <button type="button" onClick={copyMonday} className="flex min-h-11 w-fit items-center gap-2 text-sm font-semibold text-green-700">
          <Copy className="size-4" aria-hidden /> Copiar el lunes a toda la semana
        </button>
        <ul className="flex flex-col divide-y divide-ink-100">
          {WEEKDAYS_MON_FIRST.map(([w, name]) => {
            const day = days[w];
            const sorted = [...day.ranges].sort((a, b) => a.open.localeCompare(b.open));
            return (
              <li key={w} className="flex flex-col gap-2 py-3">
                <div className="flex items-center gap-2">
                  <Switch checked={day.enabled} onChange={(v) => update(w, (d) => ({ ...d, enabled: v }))} label={`Abrir el ${name.toLowerCase()}`} />
                  <span className={cn("flex-1 text-[15px] font-semibold", day.enabled ? "text-ink-900" : "text-ink-500")}>{name}</span>
                  {day.enabled ? (
                    <button
                      type="button"
                      onClick={() => update(w, (d) => ({ ...d, ranges: [...d.ranges, { open: "19:00", close: "23:00" }] }))}
                      className="flex h-11 items-center gap-1 rounded-full bg-green-50 px-3.5 text-sm font-semibold text-green-700"
                    >
                      <Plus className="size-4" aria-hidden /> Franja
                    </button>
                  ) : (
                    <span className="text-sm text-ink-500">Cerrado</span>
                  )}
                </div>
                {day.enabled &&
                  sorted.map((r, i) => {
                    const realIndex = day.ranges.indexOf(r);
                    const gap = i > 0 && sorted[i - 1].close < r.open ? `Sin atención de ${sorted[i - 1].close} a ${r.open}` : null;
                    const overlap = i > 0 && sorted[i - 1].close > r.open;
                    return (
                      <div key={realIndex} className="flex flex-col gap-1.5">
                        {gap && <p className="border-l-2 border-ink-200 pl-2 text-xs text-ink-500">{gap}</p>}
                        {overlap && <p className="text-xs text-state-noshow-ink">Esta franja se superpone con la anterior.</p>}
                        <div className="flex items-center gap-2">
                          <span className="w-14 shrink-0 text-xs text-ink-500">{rangeLabel(r, i, sorted.length)}</span>
                          <TimeSelect value={r.open} label={`${name}: abre`} onChange={(v) => update(w, (d) => ({ ...d, ranges: d.ranges.map((x, j) => (j === realIndex ? { ...x, open: v } : x)) }))} />
                          <span className="text-ink-500">–</span>
                          <TimeSelect value={r.close} label={`${name}: cierra`} onChange={(v) => update(w, (d) => ({ ...d, ranges: d.ranges.map((x, j) => (j === realIndex ? { ...x, close: v } : x)) }))} />
                          <button
                            type="button"
                            aria-label="Quitar franja"
                            disabled={day.ranges.length === 1}
                            onClick={() => update(w, (d) => ({ ...d, ranges: d.ranges.filter((_, j) => j !== realIndex) }))}
                            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-ink-100 disabled:opacity-30"
                          >
                            <X className="size-4" aria-hidden />
                          </button>
                        </div>
                        {r.close <= r.open && <p className="text-xs text-state-noshow-ink">La hora de cierre debe ser posterior a la de apertura.</p>}
                      </div>
                    );
                  })}
              </li>
            );
          })}
        </ul>
      </SettingsCard>
      <SaveButton busy={busy} onClick={submit}>Guardar horarios</SaveButton>
      <p className="text-center text-xs text-ink-500">Los cambios se aplican a las reservas nuevas. Las ya hechas no se modifican.</p>
    </>
  );
}
