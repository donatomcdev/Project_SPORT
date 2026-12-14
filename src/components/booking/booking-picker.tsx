"use client";

import { ArrowRight, CalendarDays, Check, Clock, Flame, Loader2, Moon, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { quoteBooking, reserveBooking } from "@/lib/actions/bookings";
import { PERIOD_LABELS, periodOf, type Period } from "@/lib/booking/days";
import { bookingEnd, formatDuration, validDurations } from "@/lib/booking/durations";
import { formatLaPaz, formatTimeLaPaz } from "@/lib/dates";
import { formatBs, formatBsShort } from "@/lib/money";
import type { AvailabilitySlot, BookingPrice } from "@/lib/rpc/bookings";
import { cn } from "@/lib/utils";

const PERIODS: Period[] = ["morning", "afternoon", "night"];

type Props = {
  dayHeading: string; // "Viernes 11"
  slots: AvailabilitySlot[];
  nowMs: number;
  nightStartsAt: string;
  minBookingMinutes: number;
  slotMinutes: number;
  depositPercent: number;
  pendingExpiryMinutes: number;
};

/**
 * C1 · Reservar: period tabs → 30-min slot grid → duration → summary (RF-05, RF-06).
 * Prices come from calculate_booking_price; the booking from create_booking.
 */
export function BookingPicker({
  dayHeading,
  slots,
  nowMs,
  nightStartsAt,
  minBookingMinutes,
  slotMinutes,
  depositPercent,
  pendingExpiryMinutes,
}: Props) {
  const router = useRouter();
  const durationOptions = useMemo(
    () => ({ minMinutes: minBookingMinutes, slotMinutes }),
    [minBookingMinutes, slotMinutes],
  );

  const periodSlots = useMemo(() => {
    const groups: Record<Period, number[]> = { morning: [], afternoon: [], night: [] };
    slots.forEach((slot, i) => groups[periodOf(slot.start, nightStartsAt)].push(i));
    return groups;
  }, [slots, nightStartsAt]);

  const hasFree = (p: Period) => periodSlots[p].some((i) => slots[i].isAvailable);
  const initialPeriod =
    PERIODS.find(hasFree) ?? PERIODS.find((p) => periodSlots[p].length > 0) ?? "morning";

  const [period, setPeriod] = useState<Period>(initialPeriod);
  // The chosen start is kept by time, not by index, so it survives a live
  // refresh of `slots` (LiveRefresh). If someone else takes it meanwhile, the
  // selection is dropped and the customer is told.
  const [selectedStart, setSelectedStart] = useState<string | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [price, setPrice] = useState<BookingPrice | null>(null);
  const [priceError, setPriceError] = useState<string | null>(null);
  const [quoting, startQuote] = useTransition();
  const [reserving, startReserve] = useTransition();

  const rawIndex = selectedStart === null ? -1 : slots.findIndex((s) => s.start === selectedStart);
  const rawDurations = rawIndex < 0 ? [] : validDurations(slots, rawIndex, durationOptions);
  const selectionLost = selectedStart !== null && (duration === null || !rawDurations.includes(duration));
  const startIndex = rawIndex >= 0 && !selectionLost ? rawIndex : null;
  const durations = startIndex === null ? [] : rawDurations;

  useEffect(() => {
    if (selectionLost) toast.warning("Ese horario acaba de ser reservado. Elige otro.");
  }, [selectionLost]);
  const selectedBlocks = startIndex !== null && duration ? duration / slotMinutes : 0;
  const isSelected = (i: number) =>
    startIndex !== null && i >= startIndex && i < startIndex + selectedBlocks;

  const start = startIndex !== null ? slots[startIndex].start : null;
  const end = start && duration ? bookingEnd(start, duration) : null;

  // Ask the database for the price every time the range changes.
  useEffect(() => {
    if (!start || !end) return;
    let cancelled = false;
    startQuote(async () => {
      const result = await quoteBooking(start, end);
      if (cancelled) return;
      setPrice(result.data);
      setPriceError(result.error);
    });
    return () => {
      cancelled = true;
    };
  }, [start, end]);

  function selectStart(i: number) {
    const options = validDurations(slots, i, durationOptions);
    if (options.length === 0) return;
    setPrice(null);
    setSelectedStart(slots[i].start);
    setDuration(options[0]);
  }

  function selectDuration(minutes: number) {
    setPrice(null);
    setDuration(minutes);
  }

  function reserve() {
    if (!start || !end) return;
    startReserve(async () => {
      const result = await reserveBooking(start, end);
      if (result.error !== null) {
        toast.error(result.error);
        setSelectedStart(null);
        setDuration(null);
        setPrice(null);
        router.refresh();
        return;
      }
      router.push(`/reservar/${result.data.id}/pago`);
    });
  }

  const visible = periodSlots[period];
  const showsNight = visible.some((i) => slots[i].isNight);
  const showsPromo = visible.some((i) => slots[i].hasPromotion && slots[i].isAvailable);

  if (slots.length === 0) {
    return (
      <div className="mx-4 mt-2 flex flex-col items-center gap-2 rounded-2xl bg-white px-6 py-10 text-center shadow-card">
        <Clock className="size-8 text-ink-300" aria-hidden />
        <p className="text-base font-semibold text-ink-900">La cancha está cerrada este día</p>
        <p className="text-sm text-ink-500">Elige otra fecha en la tira de días.</p>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-5", start && "pb-[300px] lg:pb-[260px]")}>
      {/* Periods */}
      <div className="grid grid-cols-3 gap-2 px-4" role="tablist" aria-label="Momento del día">
        {PERIODS.map((p) => {
          const empty = periodSlots[p].length === 0;
          return (
            <button
              key={p}
              type="button"
              role="tab"
              aria-selected={period === p}
              disabled={empty}
              onClick={() => setPeriod(p)}
              className={cn(
                "h-11 rounded-full border-[1.5px] text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                period === p
                  ? "border-pitch-900 bg-pitch-900 text-white"
                  : "border-ink-200 bg-white text-ink-900 hover:border-ink-300",
              )}
            >
              {PERIOD_LABELS[p]}
            </button>
          );
        })}
      </div>

      {/* Heading + legend */}
      <div className="flex flex-col gap-3 px-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-2xl leading-[1.05] text-ink-900">
            {dayHeading} · {PERIOD_LABELS[period]}
          </h2>
          <div className="flex gap-1.5">
            {showsPromo && (
              <span className="flex items-center gap-1 rounded-full bg-fire-soft px-2.5 py-1 font-display text-xs text-brand-red not-italic">
                <Flame className="size-3.5" aria-hidden />
                Promo
              </span>
            )}
            {visible.length > 0 && (
              <span
                className={cn(
                  "flex items-center gap-1 rounded-full px-2.5 py-1 font-display text-xs not-italic",
                  showsNight
                    ? "bg-pitch-900 text-fire-yellow"
                    : "border-[1.5px] border-green-200 bg-white text-green-700",
                )}
              >
                {showsNight ? <Moon className="size-3.5" aria-hidden /> : <Sun className="size-3.5" aria-hidden />}
                {showsNight ? "Nocturno" : "Diurno"}
              </span>
            )}
          </div>
        </div>
        <ul className="flex gap-4 text-xs text-ink-700" aria-label="Leyenda">
          <li className="flex items-center gap-1.5">
            <span className="size-3.5 rounded border-[1.5px] border-ink-300 bg-white" /> Libre
          </li>
          <li className="flex items-center gap-1.5">
            <span className="size-3.5 rounded border-[1.5px] border-dashed border-ink-300 bg-ink-100" /> Ocupado
          </li>
          <li className="flex items-center gap-1.5">
            <span className="size-3.5 rounded bg-green-600" /> Tu turno
          </li>
        </ul>
      </div>

      {/* Slots */}
      <ul className="grid grid-cols-3 gap-2 px-4" aria-label="Horarios">
        {visible.map((i) => {
          const slot = slots[i];
          const past = Date.parse(slot.start) <= nowMs;
          const selected = isSelected(i);
          const startable = slot.isAvailable && validDurations(slots, i, durationOptions).length > 0;
          const time = formatTimeLaPaz(slot.start);
          let caption = `${formatBsShort(slot.pricePerHour)} /h`;
          if (!slot.isAvailable) caption = past ? "Pasado" : "Ocupado";
          else if (!startable && !selected) caption = "Solo 30 min";

          return (
            <li key={slot.start}>
              <button
                type="button"
                onClick={() => selectStart(i)}
                disabled={!startable}
                aria-pressed={selected}
                aria-label={`${time}, ${selected ? "seleccionado" : caption}`}
                className={cn(
                  "relative flex h-[68px] w-full flex-col items-start justify-center gap-0.5 rounded-xl border-[1.5px] px-3 text-left transition-colors",
                  selected
                    ? "border-green-600 bg-green-600 text-white"
                    : slot.isAvailable
                      ? "border-ink-200 bg-white text-ink-900 enabled:hover:border-green-600"
                      : "border-dashed border-ink-300 bg-ink-100 text-ink-500",
                  !startable && slot.isAvailable && !selected && "text-ink-500",
                )}
              >
                <span className="text-lg leading-[1.2] font-semibold">{time}</span>
                <span className={cn("flex items-center gap-1 text-xs", selected ? "text-green-50" : "")}>
                  {slot.hasPromotion && slot.isAvailable && (
                    <Flame className={cn("size-3", selected ? "text-white" : "text-brand-red")} aria-hidden />
                  )}
                  {caption}
                </span>
                {selected && <Check className="absolute top-2.5 right-2.5 size-4" aria-hidden />}
              </button>
            </li>
          );
        })}
        {visible.length === 0 && (
          <li className="col-span-3 rounded-xl bg-white px-4 py-6 text-center text-sm text-ink-500">
            No hay horarios en este momento del día.
          </li>
        )}
      </ul>

      <p className="mx-4 flex items-start gap-2 rounded-xl bg-green-50 px-3 py-2.5 text-xs leading-[1.45] text-green-800">
        <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />
        Cada bloque es de {slotMinutes} min y cuesta la mitad de la tarifa por hora. El turno mínimo es de{" "}
        {formatDuration(minBookingMinutes)}.
      </p>

      {/* Duration */}
      {start && (
        <section className="flex flex-col gap-3" aria-labelledby="duration-heading">
          <div className="flex items-baseline justify-between px-4">
            <h2 id="duration-heading" className="font-display text-2xl leading-[1.05] text-ink-900">
              Duración
            </h2>
            <p className="text-xs text-ink-500">Desde las {formatTimeLaPaz(start)}</p>
          </div>
          <ul className="flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {durations.map((minutes) => (
              <li key={minutes} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={duration === minutes}
                  onClick={() => selectDuration(minutes)}
                  className={cn(
                    "h-11 min-w-[76px] rounded-full border-[1.5px] px-4 text-sm font-semibold transition-colors",
                    duration === minutes
                      ? "border-pitch-900 bg-pitch-900 text-white"
                      : "border-ink-200 bg-white text-ink-900 hover:border-ink-300",
                  )}
                >
                  {formatDuration(minutes)}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Summary sheet */}
      {start && end && duration && (
        <section
          aria-label="Resumen de la reserva"
          className="fixed inset-x-0 bottom-[calc(74px+env(safe-area-inset-bottom))] z-30 rounded-t-3xl bg-white shadow-[0_-8px_24px_-4px_rgba(10,38,23,0.12)] lg:bottom-0"
        >
          <div className="mx-auto flex max-w-md flex-col gap-3 px-4 pt-4 pb-4 lg:max-w-2xl">
            <div className="flex items-center gap-3 border-b border-ink-200 pb-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-pitch-900 text-fire-yellow">
                <CalendarDays className="size-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-base leading-[1.35] font-semibold text-ink-900">
                  {capitalize(formatLaPaz(start, "EEE d MMM").replace(".", ""))} · {formatTimeLaPaz(start)} –{" "}
                  {formatTimeLaPaz(end)}
                </p>
                <p className="text-xs text-ink-500">
                  {formatDuration(duration)} · {tariffLabel(slots, startIndex!, duration / slotMinutes)}
                </p>
              </div>
            </div>

            {priceError ? (
              <p className="text-sm text-destructive" role="alert">
                {priceError}
              </p>
            ) : (
              <dl className="flex flex-col gap-1.5 text-sm" aria-busy={quoting}>
                <Row label="Total" value={price ? formatBs(price.total) : null} />
                <Row label="Saldo en la cancha" value={price ? formatBs(price.balance) : null} />
                <div className="flex items-center justify-between pt-1">
                  <dt className="font-semibold text-ink-900">
                    Adelanto a pagar ahora ({formatPercent(depositPercent)})
                  </dt>
                  <dd className="text-xl font-bold text-green-700">
                    {price ? formatBs(price.deposit) : <Skeleton wide />}
                  </dd>
                </div>
              </dl>
            )}

            <Button
              variant="default"
              size="xl"
              className="w-full"
              disabled={!price || quoting || reserving}
              onClick={reserve}
            >
              {reserving ? <Loader2 className="animate-spin" aria-hidden /> : null}
              {price && price.deposit === 0 ? "Confirmar reserva" : "Continuar al pago"}
              {!reserving && <ArrowRight aria-hidden />}
            </Button>
            {(!price || price.deposit > 0) && (
              <p className="text-center text-xs text-ink-500">
                Tendrás {pendingExpiryMinutes} minutos para pagar con QR.
              </p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-ink-700">{label}</dt>
      <dd className="font-semibold text-ink-900">{value ?? <Skeleton />}</dd>
    </div>
  );
}

function Skeleton({ wide }: { wide?: boolean }) {
  return <span className={cn("inline-block h-4 animate-pulse rounded bg-ink-100", wide ? "w-20" : "w-16")} />;
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function formatPercent(value: number) {
  return `${new Intl.NumberFormat("es-BO", { maximumFractionDigits: 2 }).format(value)} %`;
}

/** "Tarifa nocturna", "Tarifa diurna", "Promo" or "Tarifa mixta" for the selected blocks. */
function tariffLabel(slots: AvailabilitySlot[], from: number, blocks: number) {
  const range = slots.slice(from, from + blocks);
  if (range.some((s) => s.hasPromotion)) return "Con promoción";
  if (range.every((s) => s.isNight)) return "Tarifa nocturna";
  if (range.every((s) => !s.isNight)) return "Tarifa diurna";
  return "Tarifa diurna y nocturna";
}
