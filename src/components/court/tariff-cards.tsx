import { Clock, Flame, Moon } from "lucide-react";

import { formatWeekdays, hhmm, weekBounds } from "@/lib/court";
import type { CourtInfo, Promotion } from "@/lib/data/court";
import { formatBsShort } from "@/lib/money";

/** "08:00 – 18:00" for the day tariff, from the first opening to night_starts_at. */
export function dayTariffRange(court: CourtInfo): string {
  const bounds = weekBounds(court.openingHours);
  return `${bounds?.open ?? "08:00"} – ${court.nightStartsAt}`;
}

/** "Martes · 14:00 – 17:00" for a promotion. */
export function promotionWhen(promo: Promotion): string {
  const days = formatWeekdays(promo.weekdays);
  if (promo.startTime && promo.endTime) return `${days} · ${hhmm(promo.startTime)} – ${hhmm(promo.endTime)}`;
  return days;
}

/** P1 · Inicio: day and night tariff cards side by side. */
export function TariffCards({ court }: { court: CourtInfo }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="flex flex-col gap-2 rounded-2xl bg-white p-4 shadow-card">
        <span className="flex items-center gap-1.5 font-display text-[13px] text-green-700 not-italic">
          <Clock className="size-4" aria-hidden /> Diurna
        </span>
        <p className="flex items-baseline gap-1 text-ink-900">
          <span className="font-display text-[32px] leading-none normal-case">{formatBsShort(court.dayRate)}</span>
          <span className="text-xs text-ink-500">/ hora</span>
        </p>
        <p className="text-xs text-ink-500">{dayTariffRange(court)}</p>
      </div>
      <div className="flex flex-col gap-2 rounded-2xl bg-pitch-900 p-4 shadow-card">
        <span className="flex items-center gap-1.5 font-display text-[13px] text-fire-yellow not-italic">
          <Moon className="size-4" aria-hidden /> Nocturna
        </span>
        <p className="flex items-baseline gap-1 text-white">
          <span className="font-display text-[32px] leading-none normal-case">{formatBsShort(court.nightRate)}</span>
          <span className="text-xs text-green-100">/ hora</span>
        </p>
        <p className="text-xs text-green-100">Desde las {court.nightStartsAt}</p>
      </div>
    </div>
  );
}

/** P1 · Inicio: highlighted promotion (orange → red gradient). */
export function PromoCard({ promo }: { promo: Promotion }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-linear-to-br from-fire-orange to-brand-red p-4 text-white shadow-card">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white text-brand-red">
        <Flame className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-display text-lg leading-[1.05]">{promo.name}</p>
        <p className="text-xs leading-[1.4] text-white/90">{promo.description || promotionWhen(promo)}</p>
      </div>
      <p className="shrink-0 text-right">
        <span className="block font-display text-2xl leading-none normal-case">{formatBsShort(promo.pricePerHour)}</span>
        <span className="text-xs text-white/90">/ hora</span>
      </p>
    </div>
  );
}
