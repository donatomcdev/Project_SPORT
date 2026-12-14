import { ArrowRight, CalendarX, Timer } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { BookingCard } from "@/components/booking/booking-card";
import { buttonVariants } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { isAwaitingPayment, isUpcoming, type BookingSummary } from "@/lib/booking/status";
import { getMyBookings } from "@/lib/data/bookings";
import { getCourtInfo } from "@/lib/data/court";
import { formatTimeLaPaz } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { NotificationBell } from "@/components/notifications/notification-bell";

export const metadata: Metadata = { title: "Mis reservas" };

/** C3 · Mis reservas: Próximas / Historial (RF-09). */
export default function MyBookingsPage({ searchParams }: PageProps<"/mis-reservas">) {
  return (
    <Suspense fallback={<BookingsSkeleton />}>
      <MyBookings searchParams={searchParams} />
    </Suspense>
  );
}

async function MyBookings({ searchParams }: Pick<PageProps<"/mis-reservas">, "searchParams">) {
  const session = await requireUser("/mis-reservas");
  const [{ tab }, bookings, court] = await Promise.all([searchParams, getMyBookings(session.id), getCourtInfo()]);
  const nowMs = new Date().getTime();
  const history = tab === "historial";

  const upcoming = bookings.filter((b) => isUpcoming(b, nowMs)).reverse(); // soonest first
  const past = bookings.filter((b) => !isUpcoming(b, nowMs));
  const toPay = upcoming.filter((b) => isAwaitingPayment(b, nowMs));
  const confirmed = upcoming.filter((b) => !isAwaitingPayment(b, nowMs));

  const subtitle =
    upcoming.length === 0
      ? "Sin turnos próximos"
      : `${upcoming.length} ${upcoming.length === 1 ? "próxima" : "próximas"}${toPay.length ? ` · ${toPay.length} por pagar` : ""}`;

  const card = (b: BookingSummary) => (
    <BookingCard key={b.id} booking={b} nowMs={nowMs} freeCancelHours={court.freeCancelHours} />
  );

  return (
    <>
      <header className="flex flex-col gap-4 rounded-b-3xl bg-white p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-col">
            <h1 className="font-display text-[32px] leading-none text-ink-900">Mis reservas</h1>
            <p className="text-xs leading-[1.4] text-ink-500">{subtitle}</p>
          </div>
          <NotificationBell tone="light" className="lg:hidden" />
        </div>
        <nav className="flex gap-1 rounded-full bg-ink-100 p-1" aria-label="Pestañas">
          <Tab href="/mis-reservas" active={!history}>Próximas</Tab>
          <Tab href="/mis-reservas?tab=historial" active={history}>Historial</Tab>
        </nav>
      </header>

      <div className="flex flex-col gap-3 px-4 pt-4 pb-6">
        {history ? (
          past.length ? (
            past.map(card)
          ) : (
            <Empty text="Todavía no tienes reservas pasadas." />
          )
        ) : (
          <>
            {toPay.length > 0 && (
              <p className="flex items-center gap-2.5 rounded-xl bg-amber-100 px-3.5 py-3 text-xs leading-[1.4] text-state-pending-ink">
                <Timer className="size-5 shrink-0" aria-hidden />
                {toPay.length === 1
                  ? `Tienes 1 reserva por pagar. Se libera a las ${formatTimeLaPaz(toPay[0].expiresAt!)}.`
                  : `Tienes ${toPay.length} reservas por pagar. Sube el comprobante antes de que se liberen.`}
              </p>
            )}
            {toPay.length > 0 && <SectionLabel>Por pagar</SectionLabel>}
            {toPay.map(card)}
            {confirmed.length > 0 && <SectionLabel>Confirmadas</SectionLabel>}
            {confirmed.map(card)}
            {upcoming.length === 0 && <Empty text="No tienes turnos próximos." />}
            <Link
              href="/reservar"
              className={cn(buttonVariants({ variant: "outline", size: "xl" }), "w-full rounded-xl bg-white")}
            >
              {upcoming.length ? "Reservar otro horario" : "Reservar un horario"}
              <ArrowRight aria-hidden />
            </Link>
          </>
        )}
      </div>
    </>
  );
}

function Tab({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      replace
      scroll={false}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-10 flex-1 items-center justify-center rounded-full text-sm font-semibold transition-colors",
        active ? "bg-white text-ink-900 shadow-sm" : "text-ink-500 hover:text-ink-900",
      )}
    >
      {children}
    </Link>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <h2 className="font-display text-[13px] leading-[1.2] text-ink-500 not-italic">{children}</h2>;
}

function Empty({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl bg-white px-6 py-10 text-center shadow-card">
      <CalendarX className="size-8 text-ink-300" aria-hidden />
      <p className="text-sm text-ink-500">{text}</p>
    </div>
  );
}

function BookingsSkeleton() {
  return (
    <div className="flex flex-col gap-3 p-4" aria-busy>
      <div className="h-[120px] animate-pulse rounded-3xl bg-white" />
      <div className="h-[150px] animate-pulse rounded-2xl bg-white" />
      <div className="h-[150px] animate-pulse rounded-2xl bg-white" />
    </div>
  );
}
