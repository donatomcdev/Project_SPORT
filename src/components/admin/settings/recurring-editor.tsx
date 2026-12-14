"use client";

import { Repeat } from "lucide-react";
import { useState } from "react";

import { CustomerPicker } from "@/components/admin/manual-booking-form";
import { createRecurring, generateRecurringNow, setRecurringActive } from "@/lib/actions/settings";
import { WEEKDAY_NAMES } from "@/lib/court";
import type { CustomerItem } from "@/lib/data/admin";
import type { RecurringItem } from "@/lib/data/settings-admin";
import { formatLaPaz, fromLaPazLocal } from "@/lib/dates";
import { cn } from "@/lib/utils";

import { FIELD, Field, SaveButton, SettingsCard, Switch, TimeSelect, useSave, WEEKDAYS_MON_FIRST } from "./ui";

const created = (n: number) =>
  n === 0 ? "Guardado. No se generaron reservas nuevas (ya existían u horario ocupado)." : `Guardado. Se ${n === 1 ? "generó 1 reserva" : `generaron ${n} reservas`} para los próximos días.`;

/** A6 · Reservas fijas (RN-16): weekly bookings generated up to 30 days ahead. */
export function RecurringEditor({ items, today }: { items: RecurringItem[]; today: string }) {
  const [mode, setMode] = useState<"customer" | "guest">("customer");
  const [customer, setCustomer] = useState<CustomerItem | null>(null);
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [weekday, setWeekday] = useState(2);
  const [startTime, setStartTime] = useState("20:00");
  const [endTime, setEndTime] = useState("21:00");
  const [validFrom, setValidFrom] = useState(today);
  const [validUntil, setValidUntil] = useState("");
  const [notes, setNotes] = useState("");
  const { busy, save } = useSave();

  function submit() {
    save(
      () =>
        createRecurring({
          customerId: mode === "customer" ? customer?.id : undefined,
          guestName: mode === "guest" ? guestName : undefined,
          guestPhone: mode === "guest" && guestPhone ? guestPhone : undefined,
          weekday,
          startTime,
          endTime,
          validFrom,
          validUntil: validUntil || undefined,
          notes: notes || undefined,
        }),
      created,
      () => {
        setCustomer(null);
        setGuestName("");
        setGuestPhone("");
        setNotes("");
      },
    );
  }

  return (
    <>
      <SettingsCard title="Reservas fijas" subtitle="El sistema crea las reservas de cada semana hasta 30 días adelante, confirmadas y sin adelanto. Si ese día está ocupado o bloqueado, se salta.">
        {items.length === 0 ? (
          <p className="text-sm text-ink-500">Todavía no hay reservas fijas.</p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {items.map((r) => (
              <li key={r.id} className={cn("flex items-center gap-3 rounded-xl py-2.5 pr-1 pl-3", r.isActive ? "bg-green-50" : "bg-ink-100")}>
                <Repeat className={cn("size-5 shrink-0", r.isActive ? "text-green-700" : "text-ink-500")} aria-hidden />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className={cn("truncate text-[15px] font-semibold", r.isActive ? "text-ink-900" : "text-ink-500")}>{r.name}</span>
                  <span className="text-xs text-ink-700">
                    {WEEKDAY_NAMES[r.weekday]} · {r.startTime} – {r.endTime}
                    {r.validUntil ? ` · hasta ${formatLaPaz(fromLaPazLocal(r.validUntil, "12:00"), "d MMM yyyy")}` : ""}
                  </span>
                </span>
                <Switch
                  checked={r.isActive}
                  label={`Activar reserva fija de ${r.name}`}
                  onChange={(v) => save(() => setRecurringActive(r.id, v), v ? created : () => "Reserva fija pausada. Las reservas ya creadas se mantienen.")}
                />
              </li>
            ))}
          </ul>
        )}
        {items.some((r) => r.isActive) && (
          <button type="button" disabled={busy} onClick={() => save(generateRecurringNow, (n: number) => (n ? `Se generaron ${n} reservas.` : "Todo al día: no faltaba generar reservas."))} className="min-h-11 text-sm font-semibold text-green-700 disabled:opacity-50">
            Generar ahora los próximos 30 días
          </button>
        )}
      </SettingsCard>

      <SettingsCard title="Nueva reserva fija">
        <div className="flex gap-1 rounded-full bg-ink-100 p-1">
          {(["customer", "guest"] as const).map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)} className={cn("h-10 flex-1 rounded-full text-sm font-semibold", mode === m ? "bg-white text-ink-900 shadow-sm" : "text-ink-500")}>
              {m === "customer" ? "Cliente registrado" : "Invitado"}
            </button>
          ))}
        </div>
        {mode === "customer" ? (
          <CustomerPicker value={customer} onChange={setCustomer} />
        ) : (
          <div className="grid gap-3">
            <Field label="Nombre">
              <input value={guestName} onChange={(e) => setGuestName(e.target.value)} maxLength={80} placeholder="Ej.: Equipo Los Tigres" className={FIELD} />
            </Field>
            <Field label="Celular (opcional)">
              <input inputMode="tel" value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)} placeholder="7123 4567" className={FIELD} />
            </Field>
          </div>
        )}
        <Field label="Día de la semana">
          <select value={weekday} onChange={(e) => setWeekday(Number(e.target.value))} className={FIELD}>
            {WEEKDAYS_MON_FIRST.map(([w, name]) => (
              <option key={w} value={w}>{name}</option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Desde las">
            <TimeSelect value={startTime} onChange={setStartTime} label="Hora de inicio" />
          </Field>
          <Field label="Hasta las">
            <TimeSelect value={endTime} onChange={setEndTime} label="Hora de fin" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Empieza el">
            <input type="date" value={validFrom} min={today} onChange={(e) => e.target.value && setValidFrom(e.target.value)} className={FIELD} />
          </Field>
          <Field label="Termina (opcional)">
            <input type="date" value={validUntil} min={validFrom} onChange={(e) => setValidUntil(e.target.value)} className={FIELD} />
          </Field>
        </div>
        <Field label="Nota (opcional)">
          <input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={200} className={FIELD} />
        </Field>
        <SaveButton busy={busy} onClick={submit}>Guardar reserva fija</SaveButton>
      </SettingsCard>
    </>
  );
}
