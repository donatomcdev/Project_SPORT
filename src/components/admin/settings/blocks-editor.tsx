"use client";

import { CalendarOff, Trash2 } from "lucide-react";
import { useState } from "react";

import { ActionDialog } from "@/components/admin/action-dialog";
import { createBlock, deleteBlock } from "@/lib/actions/settings";
import type { BlockedPeriod } from "@/lib/data/settings-admin";
import { formatLaPaz, formatTimeLaPaz, toDateKeyLaPaz } from "@/lib/dates";

import { FIELD, Field, SaveButton, SettingsCard, Switch, TimeSelect, useSave } from "./ui";

function describe(b: BlockedPeriod): string {
  const start = formatLaPaz(b.startsAt, "EEE d MMM");
  const lastDay = formatLaPaz(new Date(Date.parse(b.endsAt) - 1), "EEE d MMM");
  const allDay = formatTimeLaPaz(b.startsAt) === "00:00" && formatTimeLaPaz(b.endsAt) === "00:00";
  if (allDay) return start === lastDay ? `${start} · todo el día` : `${start} al ${lastDay} · días completos`;
  const sameDay = toDateKeyLaPaz(b.startsAt) === toDateKeyLaPaz(b.endsAt);
  return sameDay
    ? `${start} · ${formatTimeLaPaz(b.startsAt)} – ${formatTimeLaPaz(b.endsAt)}`
    : `${start} ${formatTimeLaPaz(b.startsAt)} al ${formatLaPaz(b.endsAt, "EEE d MMM HH:mm")}`;
}

/** A6 · Bloqueos (RN-04): holidays, maintenance or events; nobody can book inside a block. */
export function BlocksEditor({ blocks, today }: { blocks: BlockedPeriod[]; today: string }) {
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [allDay, setAllDay] = useState(true);
  const [fromTime, setFromTime] = useState("08:00");
  const [toTime, setToTime] = useState("12:00");
  const [reason, setReason] = useState("");
  const { busy, save } = useSave();

  function submit() {
    save(
      () => createBlock({ fromDate, toDate: toDate < fromDate ? fromDate : toDate, allDay, fromTime, toTime, reason }),
      "Bloqueo guardado. Ese horario ya no se puede reservar.",
      () => setReason(""),
    );
  }

  return (
    <>
      <SettingsCard title="Nuevo bloqueo" subtitle="Feriados, mantenimiento o eventos. Durante un bloqueo nadie puede reservar.">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Desde">
            <input type="date" value={fromDate} min={today} onChange={(e) => e.target.value && setFromDate(e.target.value)} className={FIELD} />
          </Field>
          <Field label="Hasta">
            <input type="date" value={toDate < fromDate ? fromDate : toDate} min={fromDate} onChange={(e) => e.target.value && setToDate(e.target.value)} className={FIELD} />
          </Field>
        </div>
        <div className="flex items-center justify-between rounded-xl bg-ink-100 pl-3.5">
          <span className="text-sm font-semibold text-ink-900">Todo el día</span>
          <Switch checked={allDay} onChange={setAllDay} label="Bloquear todo el día" />
        </div>
        {!allDay && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Hora inicio">
              <TimeSelect value={fromTime} onChange={setFromTime} label="Hora de inicio del bloqueo" />
            </Field>
            <Field label="Hora fin">
              <TimeSelect value={toTime} onChange={setToTime} label="Hora de fin del bloqueo" />
            </Field>
          </div>
        )}
        <Field label="Motivo">
          <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={120} placeholder="Ej.: Navidad, mantenimiento" className={FIELD} />
        </Field>
        <p className="text-xs text-ink-500">Si ya hay reservas en ese horario, no se cancelan solas: revísalas en la agenda.</p>
        <SaveButton busy={busy} onClick={submit}>Guardar bloqueo</SaveButton>
      </SettingsCard>

      <SettingsCard title="Próximos bloqueos">
        {blocks.length === 0 ? (
          <p className="text-sm text-ink-500">No hay bloqueos programados.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {blocks.map((b) => (
              <li key={b.id} className="flex items-center gap-3 rounded-xl bg-fire-soft px-3.5 py-2.5">
                <CalendarOff className="size-5 shrink-0 text-brand-red" aria-hidden />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-semibold text-ink-900">{b.reason || "Bloqueo"}</span>
                  <span className="text-xs text-ink-700 first-letter:uppercase">{describe(b)}</span>
                </span>
                <ActionDialog
                  trigger={(open) => (
                    <button type="button" onClick={open} aria-label="Quitar bloqueo" className="flex size-11 items-center justify-center rounded-full hover:bg-white">
                      <Trash2 className="size-5 text-ink-700" aria-hidden />
                    </button>
                  )}
                  title="¿Quitar este bloqueo?"
                  description="Ese horario vuelve a estar disponible para reservar."
                  confirmLabel="Sí, quitar"
                  success="Bloqueo quitado."
                  destructive
                  run={() => deleteBlock(b.id)}
                />
              </li>
            ))}
          </ul>
        )}
      </SettingsCard>
    </>
  );
}
