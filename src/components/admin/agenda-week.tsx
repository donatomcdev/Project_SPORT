import Link from "next/link";

import { agendaTone, type AgendaBooking } from "@/lib/admin/agenda";
import { WEEKDAY_NAMES } from "@/lib/court";
import { formatTimeLaPaz, fromLaPazLocal, toDateKeyLaPaz } from "@/lib/dates";
import { cn } from "@/lib/utils";

import { BLOCK_TONES } from "./tones";

const ROW_PX = 48; // height of one hour

/**
 * A1 · week grid (days × hours). Scrolls sideways on phones.
 * `fromHour`/`toHour` bound the visible hours (La Paz).
 */
export function AgendaWeek({
  days,
  bookings,
  fromHour,
  toHour,
  todayKey,
  nowMs,
}: {
  days: string[];
  bookings: AgendaBooking[];
  fromHour: number;
  toHour: number;
  todayKey: string;
  nowMs: number;
}) {
  const hours = Array.from({ length: toHour - fromHour }, (_, i) => fromHour + i);
  const height = hours.length * ROW_PX;

  return (
    <div className="w-full max-w-full min-w-0 overflow-x-auto rounded-2xl bg-white shadow-card">
      <div className="grid min-w-[760px] grid-cols-[52px_repeat(7,minmax(0,1fr))]">
        <div className="border-b border-ink-100" />
        {days.map((key) => {
          const d = new Date(`${key}T12:00:00Z`);
          const today = key === todayKey;
          return (
            <Link
              key={key}
              href={`/admin?d=${key}`}
              className={cn("flex flex-col border-b border-l border-ink-100 px-2.5 py-2", today && "bg-green-50")}
            >
              <span className={cn("font-display text-[11px] not-italic", today ? "text-green-700" : "text-ink-500")}>
                {WEEKDAY_NAMES[d.getUTCDay()].slice(0, 3)}
              </span>
              <span className={cn("font-display text-xl leading-none", today ? "text-green-700" : "text-ink-900")}>
                {d.getUTCDate()}
              </span>
            </Link>
          );
        })}

        <div className="relative" style={{ height }}>
          {hours.map((h, i) => (
            <span key={h} className="absolute right-2 text-[11px] text-ink-500" style={{ top: i * ROW_PX + 4 }}>
              {String(h % 24).padStart(2, "0")}:00
            </span>
          ))}
        </div>
        {days.map((key) => {
          const top0 = fromLaPazLocal(key, "00:00").getTime() + fromHour * 3_600_000;
          const dayBookings = bookings.filter((b) => toDateKeyLaPaz(b.startsAt) === key);
          const nowTop = (nowMs - top0) / 3_600_000;
          return (
            <div
              key={key}
              className={cn("relative border-l border-ink-100", key === todayKey && "bg-green-50/60")}
              style={{
                height,
                backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 ${ROW_PX - 1}px, #efefec ${ROW_PX - 1}px ${ROW_PX}px)`,
              }}
            >
              {key === todayKey && nowTop > 0 && nowTop < hours.length && (
                <span className="absolute inset-x-0 z-10 h-0.5 bg-brand-red" style={{ top: nowTop * ROW_PX }} aria-hidden>
                  <span className="absolute -top-1 -left-1 size-2.5 rounded-full bg-brand-red" />
                </span>
              )}
              {dayBookings.map((b) => {
                const tone = agendaTone(b);
                const top = ((Date.parse(b.startsAt) - top0) / 3_600_000) * ROW_PX;
                const h = ((Date.parse(b.endsAt) - Date.parse(b.startsAt)) / 3_600_000) * ROW_PX;
                if (top + h <= 0 || top >= height) return null;
                return (
                  <Link
                    key={b.id}
                    href={`/admin/reservas/${b.id}`}
                    title={`${b.name} · ${formatTimeLaPaz(b.startsAt)} – ${formatTimeLaPaz(b.endsAt)}`}
                    className={cn(
                      "absolute inset-x-1 overflow-hidden rounded-lg border-l-[3px] px-2 py-1 text-xs",
                      BLOCK_TONES[tone].block,
                      tone === "cancelled" && "z-0 opacity-80",
                    )}
                    style={{ top: Math.max(top, 0) + 2, height: Math.max(h - 4, 22) }}
                  >
                    <span className={cn("block truncate font-semibold text-ink-900", tone === "cancelled" && "line-through")}>
                      {b.name}
                    </span>
                    <span className={cn("block truncate", BLOCK_TONES[tone].label)}>
                      {formatTimeLaPaz(b.startsAt)} – {formatTimeLaPaz(b.endsAt)}
                    </span>
                  </Link>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AgendaLegend() {
  const items = [
    ["pending", "Pendiente de pago"],
    ["confirmed", "Confirmada"],
    ["review", "Comprobante por revisar"],
    ["cancelled", "Cancelada"],
    ["noshow", "No asistió"],
  ] as const;
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-700">
      {items.map(([tone, label]) => (
        <li key={tone} className="flex items-center gap-1.5">
          <span className={cn("size-2.5 rounded-sm", BLOCK_TONES[tone].dot)} aria-hidden />
          {label}
        </li>
      ))}
    </ul>
  );
}
