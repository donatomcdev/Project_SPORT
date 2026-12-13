import { Plus } from "lucide-react";
import Link from "next/link";

import { agendaTone, TONE_LABELS, type DayItem } from "@/lib/admin/agenda";
import { formatDuration } from "@/lib/booking/durations";
import { formatTimeLaPaz, toDateKeyLaPaz } from "@/lib/dates";
import { cn } from "@/lib/utils";

import { BLOCK_TONES } from "./tones";

const minutes = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 60_000);

/** A1 · day agenda (phone first): hour column + colored blocks + free gaps. */
export function AgendaDay({ items, closed }: { items: DayItem[]; closed: boolean }) {
  if (items.length === 0) {
    return (
      <p className="rounded-2xl bg-white px-4 py-8 text-center text-sm text-ink-500 shadow-card">
        {closed ? "La cancha no abre este día." : "No hay reservas este día."}
      </p>
    );
  }

  return (
    <ol className="flex flex-col gap-2.5">
      {items.map((item) => (
        <li key={`${item.kind}-${item.start}-${item.kind === "booking" ? item.booking.id : ""}`} className="flex gap-3">
          <span className="w-11 shrink-0 pt-3 font-display text-sm leading-none text-ink-500 not-italic">
            {formatTimeLaPaz(item.start)}
          </span>
          {item.kind === "free" ? <FreeBlock start={item.start} end={item.end} /> : <BookingBlock item={item} />}
        </li>
      ))}
    </ol>
  );
}

function FreeBlock({ start, end }: { start: string; end: string }) {
  const href = `/admin/reservas/nueva?d=${toDateKeyLaPaz(start)}&t=${formatTimeLaPaz(start)}`;
  return (
    <Link
      href={href}
      className="flex min-h-12 flex-1 items-center gap-2 rounded-xl border-[1.5px] border-dashed border-ink-200 px-4 text-sm text-green-700 hover:bg-green-50"
    >
      <Plus className="size-5" aria-hidden />
      Libre · {formatTimeLaPaz(start)} – {formatTimeLaPaz(end)}
    </Link>
  );
}

function BookingBlock({ item }: { item: Extract<DayItem, { kind: "booking" }> }) {
  const b = item.booking;
  const tone = agendaTone(b);
  const t = BLOCK_TONES[tone];
  const detail =
    tone === "pending" && b.expiresAt
      ? `vence a las ${formatTimeLaPaz(b.expiresAt)}`
      : b.source === "recurring"
        ? "Reserva fija"
        : formatDuration(minutes(b.startsAt, b.endsAt));

  return (
    <Link
      href={`/admin/reservas/${b.id}`}
      className={cn("flex min-h-[60px] flex-1 items-center gap-2 rounded-xl border-l-4 px-3.5 py-2.5", t.block)}
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={cn("truncate text-[15px] font-semibold text-ink-900", tone === "cancelled" && "line-through")}>
          {b.name}
        </span>
        <span className="text-xs text-ink-700">
          {formatTimeLaPaz(b.startsAt)} – {formatTimeLaPaz(b.endsAt)} · {detail}
        </span>
      </span>
      <span className={cn("shrink-0 font-display text-[11px] not-italic", t.label)}>{TONE_LABELS[tone]}</span>
    </Link>
  );
}
