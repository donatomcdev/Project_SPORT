import { ChevronLeft, ChevronRight, Eye, EyeOff, Plus, QrCode } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { AgendaDay } from "@/components/admin/agenda-day";
import { AgendaLegend, AgendaWeek } from "@/components/admin/agenda-week";
import { Logo } from "@/components/brand/logo";
import { buttonVariants } from "@/components/ui/button";
import {
  agendaTone,
  buildDayTimeline,
  openingRangesFor,
  parseDateKey,
  rangeBounds,
  shiftDateKey,
  weekKeys,
  weekStartKey,
} from "@/lib/admin/agenda";
import { requireStaff } from "@/lib/auth/session";
import { dayHeading } from "@/lib/booking/days";
import { getAgendaBookings } from "@/lib/data/admin";
import { getCourtInfo } from "@/lib/data/court";
import { formatLaPaz, fromLaPazLocal, toDateKeyLaPaz } from "@/lib/dates";
import { paymentQrStatus } from "@/lib/payment-qr";
import { cn } from "@/lib/utils";
import { LiveRefresh } from "@/components/live/live-refresh";
import { NotificationBell } from "@/components/notifications/notification-bell";

/** A1 · Agenda: day list (phone) and week grid (days × hours), RF-10. */
export default function AdminAgendaPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<AgendaSkeleton />}>
      <Agenda searchParams={searchParams} />
    </Suspense>
  );
}

async function Agenda({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  await requireStaff();
  const params = await searchParams;
  const now = new Date();
  const todayKey = toDateKeyLaPaz(now);
  const dateKey = parseDateKey(params.d, now);
  const week = params.v === "semana";
  // Cancelled bookings free their slot: hidden unless staff asks to see them.
  const showCancelled = params.canceladas === "1";

  const days = week ? weekKeys(weekStartKey(dateKey)) : [dateKey];
  const { from, to } = rangeBounds(days[0], days.at(-1)!);
  const [bookings, court] = await Promise.all([getAgendaBookings(from, to), getCourtInfo()]);

  const active = bookings.filter((b) => b.status !== "cancelled");
  const cancelledCount = bookings.length - active.length;
  const visible = showCancelled ? bookings : active;
  const counts = {
    total: active.length,
    pending: active.filter((b) => agendaTone(b) === "pending").length,
    review: active.filter((b) => agendaTone(b) === "review").length,
  };

  const step = week ? 7 : 1;
  const prev = shiftDateKey(dateKey, -step);
  const next = shiftDateKey(dateKey, step);
  const qs = (d: string, v = week, c = showCancelled) => `/admin?d=${d}${v ? "&v=semana" : ""}${c ? "&canceladas=1" : ""}`;

  const qr = paymentQrStatus(court.paymentQrPath, court.paymentQrUpdatedAt, now);

  const title = week
    ? `${formatLaPaz(fromLaPazLocal(days[0], "12:00"), "d")} al ${formatLaPaz(fromLaPazLocal(days[6], "12:00"), "d 'de' MMMM")}`
    : dayHeading(dateKey);
  const relative = dateKey === todayKey ? "Hoy · " : dateKey === shiftDateKey(todayKey, 1) ? "Mañana · " : "";

  // Visible hours for the week grid: the court's opening hours, at least 16:00–23:00.
  const openHours = court.openingHours.flatMap((r) => [Number(r.openTime.slice(0, 2)), Number(r.closeTime.slice(0, 2)) || 24]);
  const fromHour = Math.min(16, ...openHours.filter((_, i) => i % 2 === 0));
  const toHour = Math.max(23, ...openHours.filter((_, i) => i % 2 === 1));

  return (
    <>
      <LiveRefresh />
      <header className="flex flex-col gap-4 rounded-b-[28px] bg-pitch-900 px-4 pt-5 pb-4 text-white lg:rounded-none lg:bg-transparent lg:px-8 lg:pt-8 lg:pb-2 lg:text-pitch-900">
        <div className="flex items-center gap-3">
          <span className="lg:hidden">
            <Logo width={32} />
          </span>
          <div className="flex flex-1 flex-col gap-0.5">
            <h1 className="font-display text-[32px] leading-none">Agenda</h1>
            <p className="text-xs text-green-100 lg:text-sm lg:text-ink-500">
              {week ? `Semana del ${title} · ${counts.total} reservas` : "Panel del personal"}
            </p>
          </div>
          <Link
            href={`/admin/reservas/nueva?d=${dateKey}`}
            className={cn(buttonVariants({ variant: "brand", size: "xl" }), "hidden lg:inline-flex")}
          >
            <Plus aria-hidden /> Reserva manual
          </Link>
          <NotificationBell className="lg:hidden" />
        </div>

        <div className="flex flex-col gap-3 lg:flex-row-reverse lg:items-center lg:justify-end">
          <nav className="flex gap-1 rounded-full bg-pitch-800 p-1 lg:w-56 lg:bg-white lg:shadow-card" aria-label="Vista">
            <ViewTab href={qs(dateKey, false)} active={!week}>Día</ViewTab>
            <ViewTab href={qs(dateKey, true)} active={week}>Semana</ViewTab>
          </nav>
          <div className="flex items-center gap-2 lg:mr-auto">
            <NavButton href={qs(prev)} label={week ? "Semana anterior" : "Día anterior"}>
              <ChevronLeft className="size-5" aria-hidden />
            </NavButton>
            <div className="flex flex-1 flex-col items-center lg:min-w-56">
              <p className="font-display text-[22px] leading-none capitalize">
                {week ? `Semana del ${title}` : `${relative}${title}`}
              </p>
              {!week && (
                <p className="text-xs text-green-100 capitalize lg:text-ink-500">
                  {formatLaPaz(fromLaPazLocal(dateKey, "12:00"), "MMMM yyyy")}
                </p>
              )}
            </div>
            <NavButton href={qs(next)} label={week ? "Semana siguiente" : "Día siguiente"}>
              <ChevronRight className="size-5" aria-hidden />
            </NavButton>
            {dateKey !== todayKey && (
              <Link
                href={qs(todayKey)}
                className="flex h-11 items-center rounded-full bg-pitch-800 px-4 text-sm font-semibold lg:bg-white lg:shadow-card"
              >
                Hoy
              </Link>
            )}
          </div>
        </div>
      </header>

      {qr.state !== "ok" && (
        <Link
          href="/admin/configuracion"
          className="mx-4 mt-3 flex min-h-11 items-center gap-3 rounded-2xl border border-state-pending bg-amber-50 px-4 py-3 text-sm text-state-pending-ink lg:mx-8"
        >
          <QrCode className="size-5 shrink-0" aria-hidden />
          <span className="flex-1">
            <span className="font-semibold">
              {qr.state === "missing" ? "No hay QR de pago." : "El QR de pago ya venció."}
            </span>{" "}
            Sube el de esta semana para que los clientes puedan pagar.
          </span>
          <ChevronRight className="size-4 shrink-0" aria-hidden />
        </Link>
      )}

      <div className="flex flex-col gap-4 px-4 pt-4 lg:px-8">
        <div className="grid grid-cols-3 gap-2.5 lg:max-w-xl">
          <Stat value={counts.total} label="Reservas" className="bg-white text-ink-900" />
          <Stat value={counts.pending} label="Por pagar" className="bg-amber-100 text-state-pending-ink" />
          <Stat value={counts.review} label="Por revisar" className="bg-blue-100 text-state-review-ink" href="/admin/comprobantes" />
        </div>

        {cancelledCount > 0 && (
          <Link
            href={qs(dateKey, week, !showCancelled)}
            className="-my-1 flex min-h-11 w-fit items-center gap-2 text-sm font-semibold text-ink-700"
          >
            {showCancelled ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
            {showCancelled
              ? "Ocultar canceladas"
              : `Ver ${cancelledCount === 1 ? "1 cancelada" : `${cancelledCount} canceladas`}`}
          </Link>
        )}

        {week ? (
          <>
            <AgendaLegend />
            <AgendaWeek days={days} bookings={visible} fromHour={fromHour} toHour={toHour} todayKey={todayKey} nowMs={now.getTime()} />
          </>
        ) : (
          <AgendaDay
            items={buildDayTimeline(openingRangesFor(court.openingHours, dateKey), visible)}
            closed={openingRangesFor(court.openingHours, dateKey).length === 0}
            nowMs={dateKey === todayKey ? now.getTime() : undefined}
          />
        )}
      </div>

      <Link
        href={`/admin/reservas/nueva?d=${dateKey}`}
        className={cn(
          buttonVariants({ variant: "brand", size: "xl" }),
          "fixed right-4 bottom-[calc(88px+env(safe-area-inset-bottom))] z-30 rounded-full px-6 shadow-card lg:hidden",
        )}
      >
        <Plus aria-hidden /> Reserva manual
      </Link>
    </>
  );
}

function ViewTab({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-11 flex-1 items-center justify-center rounded-full text-sm font-semibold transition-colors",
        active ? "bg-white text-ink-900 lg:bg-pitch-900 lg:text-white" : "text-white lg:text-ink-700",
      )}
    >
      {children}
    </Link>
  );
}

function NavButton({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="flex size-11 shrink-0 items-center justify-center rounded-full bg-pitch-800 lg:bg-white lg:shadow-card"
    >
      {children}
    </Link>
  );
}

function Stat({ value, label, className, href }: { value: number; label: string; className: string; href?: string }) {
  const body = (
    <>
      <span className="font-display text-[28px] leading-none">{value}</span>
      <span className="text-xs">{label}</span>
    </>
  );
  const cls = cn("flex flex-col gap-1 rounded-2xl px-3.5 py-3 shadow-card", className);
  return href ? <Link href={href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}

function AgendaSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="h-44 rounded-b-[28px] bg-pitch-900 lg:hidden" />
      <div className="flex flex-col gap-3 px-4 lg:px-8 lg:pt-8">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="h-16 animate-pulse rounded-xl bg-white" />
        ))}
      </div>
    </div>
  );
}
