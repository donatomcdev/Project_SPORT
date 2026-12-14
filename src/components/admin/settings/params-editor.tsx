"use client";

import { useState } from "react";

import { saveParams } from "@/lib/actions/settings";
import type { AdminSettings } from "@/lib/data/settings-admin";

import { FIELD, Field, SaveButton, SettingsCard, useSave } from "./ui";

const FIELDS = [
  ["depositPercent", "Adelanto (%)", "Porcentaje del total que se paga al reservar (RN-07)."],
  ["minBookingMinutes", "Reserva mínima (minutos)", "En múltiplos de 30."],
  ["maxAdvanceDays", "Días de anticipación", "Hasta cuántos días adelante pueden reservar los clientes."],
  ["pendingExpiryMinutes", "Plazo para pagar (minutos)", "Después de este tiempo sin comprobante, la reserva se libera."],
  ["freeCancelHours", "Cancelación sin costo (horas)", "Con menos tiempo que esto, se retiene el adelanto."],
  ["noShowBlockThreshold", "Faltas para bloquear", "Inasistencias que bloquean la cuenta del cliente."],
  ["reminderMinutesBefore", "Recordatorio (minutos antes)", "Cuándo se avisa al cliente y al personal antes de cada reserva (ej.: 30 o 60). 0 lo desactiva."],
] as const;

type Key = (typeof FIELDS)[number][0];

/** A6 · Parámetros: business rules stored in settings. */
export function ParamsEditor({ settings }: { settings: AdminSettings }) {
  const [values, setValues] = useState<Record<Key, string>>(
    () => Object.fromEntries(FIELDS.map(([k]) => [k, String(settings[k])])) as Record<Key, string>,
  );
  const { busy, save } = useSave();

  return (
    <>
      <SettingsCard title="Parámetros" subtitle="Reglas de reserva. Los cambios se aplican a las reservas nuevas.">
        <div className="grid gap-4 sm:grid-cols-2">
          {FIELDS.map(([key, label, hint]) => (
            <Field key={key} label={label} hint={hint}>
              <input
                inputMode="numeric"
                value={values[key]}
                onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
                className={FIELD}
              />
            </Field>
          ))}
        </div>
      </SettingsCard>
      <SaveButton busy={busy} onClick={() => save(() => saveParams(values), "Parámetros guardados.")}>Guardar parámetros</SaveButton>
    </>
  );
}
