"use client";

import { Flame, Moon, Pencil, Plus, Sun, Trash2 } from "lucide-react";
import { useState } from "react";

import { ActionDialog } from "@/components/admin/action-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { deletePromotion, savePromotion, saveRates, setPromotionActive } from "@/lib/actions/settings";
import { formatWeekdays } from "@/lib/court";
import type { AdminPromotion } from "@/lib/data/settings-admin";
import { formatLaPaz, fromLaPazLocal } from "@/lib/dates";
import { formatBsShort } from "@/lib/money";
import { cn } from "@/lib/utils";

import { FIELD, Field, SaveButton, SettingsCard, Switch, TimeSelect, useSave, WEEKDAYS_MON_FIRST } from "./ui";

type Rates = { dayRate: number; nightRate: number; nightStartsAt: string };

function promoSummary(p: AdminPromotion): string {
  const parts = [`${formatBsShort(p.pricePerHour)} / h`];
  if (p.weekdays?.length) parts.push(formatWeekdays(p.weekdays));
  if (p.startTime && p.endTime) parts.push(`${p.startTime} – ${p.endTime}`);
  if (p.validUntil) parts.push(`hasta ${formatLaPaz(fromLaPazLocal(p.validUntil, "12:00"), "d MMM")}`);
  return parts.join(" · ");
}

/** A6 · Tarifas y promos (RN-05, RN-06). */
export function RatesEditor({ rates, promotions, today }: { rates: Rates; promotions: AdminPromotion[]; today: string }) {
  const [day, setDay] = useState(String(rates.dayRate));
  const [night, setNight] = useState(String(rates.nightRate));
  const [nightStarts, setNightStarts] = useState(rates.nightStartsAt);
  const [editing, setEditing] = useState<AdminPromotion | "new" | null>(null);
  const { busy, save } = useSave();

  return (
    <>
      <SettingsCard title="Tarifas por hora">
        <RateRow icon={<Sun className="size-5 text-green-700" aria-hidden />} iconClass="bg-green-50" label="Diurna" value={day} onChange={setDay} />
        <RateRow icon={<Moon className="size-5 text-fire-yellow" aria-hidden />} iconClass="bg-pitch-900" label="Nocturna" value={night} onChange={setNight} />
        <div className="flex items-center gap-3">
          <span className="flex-1 text-sm text-ink-700">La tarifa nocturna empieza a las</span>
          <div className="w-32">
            <TimeSelect value={nightStarts} onChange={setNightStarts} label="Inicio de la tarifa nocturna" />
          </div>
        </div>
        <SaveButton
          busy={busy}
          onClick={() => save(() => saveRates({ dayRate: day.replace(",", "."), nightRate: night.replace(",", "."), nightStartsAt: nightStarts }), "Tarifas guardadas.")}
        >
          Guardar tarifas
        </SaveButton>
      </SettingsCard>

      <SettingsCard
        title="Promociones"
        action={
          <button type="button" onClick={() => setEditing("new")} className="flex h-11 items-center gap-1 text-sm font-semibold text-green-700">
            <Plus className="size-4" aria-hidden /> Nueva
          </button>
        }
      >
        {promotions.length === 0 && <p className="text-sm text-ink-500">Todavía no hay promociones.</p>}
        <ul className="flex flex-col gap-2.5">
          {promotions.map((p) => {
            const expired = p.validUntil != null && p.validUntil < today;
            return (
              <li key={p.id} className={cn("flex items-center gap-3 rounded-xl py-2.5 pr-1 pl-3", p.isActive && !expired ? "bg-fire-soft" : "bg-ink-100")}>
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white">
                  <Flame className={cn("size-5", p.isActive && !expired ? "text-brand-red" : "text-ink-500")} aria-hidden />
                </span>
                <button type="button" onClick={() => setEditing(p)} className="flex min-w-0 flex-1 flex-col text-left">
                  <span className={cn("flex items-center gap-1.5 text-[15px] font-semibold", p.isActive ? "text-ink-900" : "text-ink-500")}>
                    <span className="truncate">{p.name}</span>
                    <Pencil className="size-3.5 shrink-0 text-ink-500" aria-hidden />
                  </span>
                  <span className="text-xs text-ink-700">{promoSummary(p)}{expired ? " · vencida" : ""}</span>
                </button>
                <Switch
                  checked={p.isActive}
                  label={`Activar ${p.name}`}
                  onChange={(v) => save(() => setPromotionActive(p.id, v), v ? "Promoción activada." : "Promoción pausada.")}
                />
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-ink-500">Si dos promociones coinciden, se aplica la más barata.</p>
      </SettingsCard>

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[92dvh] max-w-[calc(100%-1rem)] gap-4 overflow-y-auto rounded-2xl p-5 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl leading-[1.05]">{editing === "new" ? "Nueva promoción" : "Editar promoción"}</DialogTitle>
          </DialogHeader>
          {editing !== null && (
            <PromoForm key={editing === "new" ? "new" : editing.id} promo={editing === "new" ? null : editing} today={today} onDone={() => setEditing(null)} />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function RateRow({ icon, iconClass, label, value, onChange }: { icon: React.ReactNode; iconClass: string; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center gap-3">
      <span className={cn("flex size-10 items-center justify-center rounded-xl", iconClass)}>{icon}</span>
      <span className="flex-1 text-[15px] font-semibold text-ink-900">{label}</span>
      <label className="flex h-12 w-36 items-center gap-1 rounded-xl border-[1.5px] border-ink-200 px-3 focus-within:border-green-700">
        <span className="text-sm text-ink-500">Bs</span>
        <input inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} aria-label={`Tarifa ${label.toLowerCase()} por hora`} className="w-full min-w-0 text-right text-base font-semibold outline-none" />
        <span className="text-xs whitespace-nowrap text-ink-500">/ h</span>
      </label>
    </div>
  );
}

function PromoForm({ promo, today, onDone }: { promo: AdminPromotion | null; today: string; onDone: () => void }) {
  const [name, setName] = useState(promo?.name ?? "");
  const [description, setDescription] = useState(promo?.description ?? "");
  const [price, setPrice] = useState(promo ? String(promo.pricePerHour) : "");
  const [validFrom, setValidFrom] = useState(promo?.validFrom ?? today);
  const [validUntil, setValidUntil] = useState(promo?.validUntil ?? "");
  const [weekdays, setWeekdays] = useState<number[]>(promo?.weekdays ?? []);
  const [hasRange, setHasRange] = useState(Boolean(promo?.startTime));
  const [startTime, setStartTime] = useState(promo?.startTime ?? "08:00");
  const [endTime, setEndTime] = useState(promo?.endTime ?? "12:00");
  const { busy, save } = useSave();

  const toggleDay = (w: number) => setWeekdays((prev) => (prev.includes(w) ? prev.filter((x) => x !== w) : [...prev, w]));

  return (
    <div className="flex flex-col gap-3.5">
      <Field label="Nombre">
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Ej.: Promo martes" className={FIELD} />
      </Field>
      <Field label="Precio por hora (Bs)">
        <input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} className={FIELD} />
      </Field>
      <Field label="Descripción (opcional)" hint="Se muestra en Inicio.">
        <input value={description} onChange={(e) => setDescription(e.target.value)} maxLength={160} className={FIELD} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Desde">
          <input type="date" value={validFrom} onChange={(e) => e.target.value && setValidFrom(e.target.value)} className={FIELD} />
        </Field>
        <Field label="Hasta (opcional)">
          <input type="date" value={validUntil} min={validFrom} onChange={(e) => setValidUntil(e.target.value)} className={FIELD} />
        </Field>
      </div>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="pb-1.5 text-sm font-semibold text-ink-900">Días (ninguno = todos)</legend>
        <div className="flex flex-wrap gap-1.5">
          {WEEKDAYS_MON_FIRST.map(([w, name, short]) => (
            <button
              key={w}
              type="button"
              aria-pressed={weekdays.includes(w)}
              aria-label={name}
              onClick={() => toggleDay(w)}
              className={cn("size-11 rounded-full text-sm font-semibold", weekdays.includes(w) ? "bg-pitch-900 text-white" : "bg-ink-100 text-ink-700")}
            >
              {short}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="flex items-center justify-between rounded-xl bg-ink-100 pl-3.5">
        <span className="text-sm font-semibold text-ink-900">Solo en una franja horaria</span>
        <Switch checked={hasRange} onChange={setHasRange} label="Limitar a una franja horaria" />
      </div>
      {hasRange && (
        <div className="grid grid-cols-2 gap-3">
          <TimeSelect value={startTime} onChange={setStartTime} label="Inicio de la promoción" />
          <TimeSelect value={endTime} onChange={setEndTime} label="Fin de la promoción" />
        </div>
      )}
      <SaveButton
        busy={busy}
        onClick={() =>
          save(
            () =>
              savePromotion({
                id: promo?.id,
                name,
                description,
                pricePerHour: price.replace(",", "."),
                validFrom,
                validUntil: validUntil || undefined,
                weekdays,
                startTime: hasRange ? startTime : undefined,
                endTime: hasRange ? endTime : undefined,
              }),
            "Promoción guardada.",
            onDone,
          )
        }
      >
        Guardar promoción
      </SaveButton>
      {promo && (
        <ActionDialog
          trigger={(open) => (
            <button type="button" onClick={open} className="flex min-h-11 items-center justify-center gap-2 text-sm font-semibold text-brand-red">
              <Trash2 className="size-4" aria-hidden /> Eliminar promoción
            </button>
          )}
          title="¿Eliminar la promoción?"
          description="Las reservas ya hechas mantienen su precio."
          confirmLabel="Sí, eliminar"
          success="Promoción eliminada."
          destructive
          run={async () => {
            const r = await deletePromotion(promo.id);
            if (!r.error) onDone();
            return r;
          }}
        />
      )}
    </div>
  );
}
