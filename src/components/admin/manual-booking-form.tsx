"use client";

import { Check, Loader2, Search, UserRound, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createManualBookingAction, searchCustomersAction } from "@/lib/actions/admin";
import { quoteBooking } from "@/lib/actions/bookings";
import { maxMinutesFrom, startTimesFor } from "@/lib/admin/agenda";
import { formatDuration } from "@/lib/booking/durations";
import type { OpeningRange } from "@/lib/court";
import type { CustomerItem } from "@/lib/data/admin";
import { fromLaPazLocal } from "@/lib/dates";
import { formatBs } from "@/lib/money";
import { formatPhone } from "@/lib/phone";
import { cn } from "@/lib/utils";

type Props = {
  initialDate: string;
  initialTime?: string;
  openingHours: OpeningRange[];
  slotMinutes: number;
  minMinutes: number;
};

/** RF-11 · manual booking: registered customer or guest, optional "adelanto pagado". */
export function ManualBookingForm({ initialDate, initialTime, openingHours, slotMinutes, minMinutes }: Props) {
  const router = useRouter();
  const [date, setDate] = useState(initialDate);
  const times = useMemo(() => startTimesFor(openingHours, date, slotMinutes, minMinutes), [openingHours, date, slotMinutes, minMinutes]);
  const [time, setTime] = useState(initialTime && times.includes(initialTime) ? initialTime : (times[0] ?? ""));
  const validTime = times.includes(time) ? time : (times[0] ?? "");
  const maxMinutes = validTime ? maxMinutesFrom(openingHours, date, validTime) : 0;
  const durations = useMemo(() => {
    const list: number[] = [];
    for (let m = minMinutes; m <= Math.min(maxMinutes, 360); m += slotMinutes) list.push(m);
    return list;
  }, [maxMinutes, minMinutes, slotMinutes]);
  const [duration, setDuration] = useState(minMinutes);
  const validDuration = durations.includes(duration) ? duration : (durations[0] ?? 0);

  const [mode, setMode] = useState<"customer" | "guest">("customer");
  const [customer, setCustomer] = useState<CustomerItem | null>(null);
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [depositPaid, setDepositPaid] = useState(false);
  const [notes, setNotes] = useState("");
  const [quote, setQuote] = useState<{ key: string; total: number; deposit: number; error?: string } | null>(null);
  const [busy, startTransition] = useTransition();

  const starts = validTime ? fromLaPazLocal(date, validTime).toISOString() : "";
  const ends = starts ? new Date(Date.parse(starts) + validDuration * 60_000).toISOString() : "";
  const quoteKey = `${starts}|${ends}`;

  useEffect(() => {
    if (!starts || !validDuration) return;
    let cancelled = false;
    quoteBooking(starts, ends).then((r) => {
      if (cancelled) return;
      setQuote(r.data ? { key: quoteKey, total: r.data.total, deposit: r.data.deposit } : { key: quoteKey, total: 0, deposit: 0, error: r.error ?? "" });
    });
    return () => {
      cancelled = true;
    };
  }, [starts, ends, validDuration, quoteKey]);

  const currentQuote = quote?.key === quoteKey ? quote : null;

  function submit() {
    if (!starts || !validDuration) return toast.error("Elige un horario.");
    if (mode === "customer" && !customer) return toast.error("Busca y elige un cliente, o cambia a invitado.");
    startTransition(async () => {
      const result = await createManualBookingAction({
        starts,
        ends,
        customerId: mode === "customer" ? customer?.id : undefined,
        guestName: mode === "guest" ? guestName : undefined,
        guestPhone: mode === "guest" && guestPhone ? guestPhone : undefined,
        depositPaid,
        notes: notes || undefined,
      });
      if (result.error !== null) {
        toast.error(result.error);
        return;
      }
      toast.success("Reserva registrada y confirmada.");
      router.push(`/admin/reservas/${result.data.id}`);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <Section title="Turno">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Fecha" htmlFor="mb-date" className="col-span-2">
            <Input id="mb-date" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="h-12 text-base" />
          </Field>
          <Field label="Hora de inicio" htmlFor="mb-time">
            <select id="mb-time" value={validTime} onChange={(e) => setTime(e.target.value)} className={SELECT} disabled={!times.length}>
              {times.length === 0 && <option>Cerrado</option>}
              {times.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </Field>
          <Field label="Duración" htmlFor="mb-duration">
            <select id="mb-duration" value={validDuration} onChange={(e) => setDuration(Number(e.target.value))} className={SELECT} disabled={!durations.length}>
              {durations.map((m) => (
                <option key={m} value={m}>{formatDuration(m)}</option>
              ))}
            </select>
          </Field>
        </div>
        {times.length === 0 && <p className="text-sm text-state-noshow-ink">La cancha no abre ese día.</p>}
      </Section>

      <Section title="Cliente">
        <div className="flex gap-1 rounded-full bg-ink-100 p-1">
          {(["customer", "guest"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={cn("h-10 flex-1 rounded-full text-sm font-semibold", mode === m ? "bg-white text-ink-900 shadow-sm" : "text-ink-500")}
            >
              {m === "customer" ? "Cliente registrado" : "Invitado"}
            </button>
          ))}
        </div>
        {mode === "customer" ? (
          <CustomerPicker value={customer} onChange={setCustomer} />
        ) : (
          <div className="flex flex-col gap-3">
            <Field label="Nombre" htmlFor="mb-guest">
              <Input id="mb-guest" value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="Ej.: Equipo Los Tigres" className="h-12 text-base" maxLength={80} />
            </Field>
            <Field label="Celular (opcional)" htmlFor="mb-phone">
              <Input id="mb-phone" inputMode="tel" value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)} placeholder="7123 4567" className="h-12 text-base" />
            </Field>
          </div>
        )}
      </Section>

      <Section title="Pago">
        <dl className="flex flex-col gap-2 text-sm">
          <Row label="Total">{currentQuote?.error ? "—" : currentQuote ? formatBs(currentQuote.total) : "…"}</Row>
          <Row label="Adelanto">{currentQuote?.error ? "—" : currentQuote ? formatBs(currentQuote.deposit) : "…"}</Row>
        </dl>
        {currentQuote?.error && <p className="text-sm text-state-noshow-ink">{currentQuote.error}</p>}
        <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl bg-ink-100 px-3.5">
          <input type="checkbox" checked={depositPaid} onChange={(e) => setDepositPaid(e.target.checked)} className="size-5 accent-green-700" />
          <span className="text-sm font-semibold text-ink-900">El adelanto ya está pagado</span>
        </label>
        <Field label="Nota interna (opcional)" htmlFor="mb-notes">
          <textarea
            id="mb-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={300}
            rows={2}
            className="w-full rounded-xl border border-ink-200 bg-white px-3 py-2.5 text-base outline-none focus-visible:border-green-700"
          />
        </Field>
      </Section>

      <Button size="xl" variant="brand" className="w-full" disabled={busy || !starts || !validDuration} onClick={submit}>
        {busy && <Loader2 className="animate-spin" aria-hidden />}
        Registrar reserva
      </Button>
      <p className="text-center text-xs text-ink-500">La reserva manual queda confirmada al momento.</p>
    </div>
  );
}

const SELECT = "h-12 w-full rounded-xl border border-ink-200 bg-white px-3 text-base outline-none focus-visible:border-green-700 disabled:opacity-50";

export function CustomerPicker({ value, onChange }: { value: CustomerItem | null; onChange: (c: CustomerItem | null) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CustomerItem[]>([]);
  const [loading, startSearch] = useTransition();

  useEffect(() => {
    if (query.trim().length < 2) return;
    const id = setTimeout(() => startSearch(async () => setResults(await searchCustomersAction(query))), 300);
    return () => clearTimeout(id);
  }, [query]);

  if (value) {
    return (
      <div className="flex items-center gap-3 rounded-xl bg-green-50 px-3.5 py-3">
        <Check className="size-5 text-green-700" aria-hidden />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-semibold text-ink-900">{value.fullName || "Sin nombre"}</span>
          <span className="text-xs text-ink-500">
            {formatPhone(value.phone)}
            {value.isBlocked && " · Cuenta bloqueada"}
          </span>
        </span>
        <button type="button" onClick={() => onChange(null)} aria-label="Quitar cliente" className="flex size-11 items-center justify-center rounded-full hover:bg-green-100">
          <X className="size-5" aria-hidden />
        </button>
      </div>
    );
  }

  const shown = query.trim().length >= 2 ? results : [];
  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <Search className="absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-ink-500" aria-hidden />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por nombre o celular"
          aria-label="Buscar cliente"
          className="h-12 pl-11 text-base"
        />
        {loading && <Loader2 className="absolute top-1/2 right-3.5 size-4 -translate-y-1/2 animate-spin text-ink-500" aria-hidden />}
      </div>
      {shown.length > 0 && (
        <ul className="flex flex-col divide-y divide-ink-100 rounded-xl border border-ink-200 bg-white">
          {shown.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => onChange(c)} className="flex min-h-12 w-full items-center gap-3 px-3.5 py-2 text-left hover:bg-ink-100">
                <UserRound className="size-5 text-ink-500" aria-hidden />
                <span className="flex flex-col">
                  <span className="text-sm font-semibold text-ink-900">{c.fullName || "Sin nombre"}</span>
                  <span className="text-xs text-ink-500">
                    {formatPhone(c.phone)} · {c.bookings} reservas{c.isBlocked ? " · Bloqueado" : ""}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {query.trim().length >= 2 && !loading && shown.length === 0 && (
        <p className="text-sm text-ink-500">Sin resultados. Puedes registrarlo como invitado.</p>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-card">
      <h2 className="font-display text-xs text-ink-500 not-italic">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, htmlFor, className, children }: { label: string; htmlFor: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={htmlFor} className="text-sm font-semibold text-ink-900">{label}</Label>
      {children}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between">
      <dt className="text-ink-700">{label}</dt>
      <dd className="font-semibold text-ink-900">{children}</dd>
    </div>
  );
}
