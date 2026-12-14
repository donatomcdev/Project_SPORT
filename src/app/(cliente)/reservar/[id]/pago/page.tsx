import { ArrowRight, CalendarX, CheckCircle2, ChevronLeft, MapPin } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BankCard, QrCard } from "@/components/booking/payment-info";
import { PaymentFlow, ReleasedNotice } from "@/components/booking/payment-flow";
import { SaveTicketButton } from "@/components/booking/save-ticket-button";
import { buttonVariants } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { formatDuration } from "@/lib/booking/durations";
import { paymentLine, type BookingSummary } from "@/lib/booking/status";
import { directionsLink } from "@/lib/court";
import { getMyBooking } from "@/lib/data/bookings";
import { getCourtInfo, type CourtInfo } from "@/lib/data/court";
import { formatLaPaz, formatTimeLaPaz } from "@/lib/dates";
import { formatBs } from "@/lib/money";
import { cn } from "@/lib/utils";
import { waLink } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Pagar adelanto" };

/** C2 · Pago del adelanto (RF-07, RF-08, RN-08 a RN-10). */
export default function PaymentPage({ params }: PageProps<"/reservar/[id]/pago">) {
  return (
    <>
      <header className="flex items-center gap-3 bg-white px-4 py-3.5">
        <Link
          href="/mis-reservas"
          aria-label="Ir a mis reservas"
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-ink-100 text-ink-900"
        >
          <ChevronLeft className="size-6" aria-hidden />
        </Link>
        <div>
          <h1 className="font-display text-2xl leading-[1.05] text-ink-900">Pagar adelanto</h1>
          <p className="text-xs leading-[1.4] text-ink-500">Paso 2 de 2</p>
        </div>
      </header>
      <div className="flex flex-col gap-4 px-4 pt-4 pb-6">
        <Suspense fallback={<div className="h-[400px] animate-pulse rounded-2xl bg-white" aria-busy />}>
          <Payment params={params} />
        </Suspense>
      </div>
    </>
  );
}

async function Payment({ params }: Pick<PageProps<"/reservar/[id]/pago">, "params">) {
  const { id } = await params;
  const session = await requireUser(`/reservar/${id}/pago`);
  const [booking, court] = await Promise.all([getMyBooking(session.id, id), getCourtInfo()]);
  if (!booking) notFound();

  const nowMs = new Date().getTime();
  const summary = <Summary booking={booking} />;

  if (booking.status === "cancelled") {
    return booking.cancelReason === "expired" ? <ReleasedNotice /> : <Cancelled booking={booking} />;
  }
  if (booking.status === "confirmed") return <Confirmed booking={booking} court={court} />;

  return (
    <PaymentFlow
      bookingId={booking.id}
      userId={session.id}
      expiresAt={booking.expiresAt}
      totalMinutes={court.pendingExpiryMinutes}
      serverNowMs={nowMs}
      summary={summary}
      helpHref={waLink(court.whatsappPhone, `Hola, tengo problemas para pagar el adelanto de mi reserva ${booking.code} (${when(booking)}).`)}
    >
      <QrCard court={court} amount={booking.depositAmount} />
      <BankCard court={court} />
    </PaymentFlow>
  );
}

function when(b: BookingSummary) {
  const day = formatLaPaz(b.startsAt, "EEE d MMM").replace(".", "");
  return `${day.charAt(0).toUpperCase()}${day.slice(1)} · ${formatTimeLaPaz(b.startsAt)} – ${formatTimeLaPaz(b.endsAt)}`;
}

function Summary({ booking: b }: { booking: BookingSummary }) {
  const minutes = Math.round((Date.parse(b.endsAt) - Date.parse(b.startsAt)) / 60_000);
  return (
    <section className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3.5 shadow-card" aria-label="Resumen">
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-[1.35] font-semibold text-ink-900">{when(b)}</p>
        <p className="text-xs leading-[1.4] text-ink-500">
          {formatDuration(minutes)} · Total {formatBs(b.totalPrice)} · saldo en cancha {formatBs(b.totalPrice - b.depositAmount)}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-xs leading-[1.4] text-ink-500">Adelanto</p>
        <p className="text-xl leading-[1.2] font-bold text-green-700">{formatBs(b.depositAmount)}</p>
      </div>
    </section>
  );
}

/** The peak of the flow: the booking is confirmed and the ticket is ready to share. */
function Confirmed({ booking: b, court }: { booking: BookingSummary; court: CourtInfo }) {
  const pay = paymentLine(b);
  const directions = directionsLink(court.latitude, court.longitude);
  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-white px-5 pt-8 pb-5 shadow-card">
      <div className="flex flex-col items-center gap-2 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-green-100">
          <CheckCircle2 className="size-8 text-green-700" aria-hidden />
        </span>
        <h2 className="font-display text-[32px] leading-[1.05] text-ink-900">¡Reserva confirmada!</h2>
        <p className="text-sm text-ink-700">{when(b)}</p>
        <p className="text-xs text-ink-500">Código {b.code}</p>
      </div>
      <dl className="flex flex-col gap-2 rounded-xl bg-ink-100 px-4 py-3 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-ink-500">Adelanto pagado</dt>
          <dd className="font-semibold text-green-700">{formatBs(pay.paid)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-ink-500">Saldo a pagar en la cancha</dt>
          <dd className="font-semibold text-ink-900">{formatBs(pay.balance)}</dd>
        </div>
      </dl>
      <SaveTicketButton bookingId={b.id} code={b.code} className="h-12" />
      <div className="flex gap-2">
        {directions && (
          <a
            href={directions}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants({ variant: "outline" }), "h-11 flex-1 rounded-full")}
          >
            <MapPin aria-hidden /> Cómo llegar
          </a>
        )}
        <Link href="/mis-reservas" className={cn(buttonVariants({ variant: "outline" }), "h-11 flex-1 rounded-full")}>
          Mis reservas
        </Link>
      </div>
    </div>
  );
}

function Cancelled({ booking: b }: { booking: BookingSummary }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl bg-white px-6 py-10 text-center shadow-card">
      <CalendarX className="size-12 text-ink-300" aria-hidden />
      <h2 className="font-display text-2xl leading-[1.05] text-ink-900">Reserva cancelada</h2>
      <p className="text-sm text-ink-500">{when(b)} · Código {b.code}</p>
      <Link href="/mis-reservas" className={cn(buttonVariants({ size: "xl" }), "mt-2 w-full")}>
        Ver mis reservas <ArrowRight aria-hidden />
      </Link>
    </div>
  );
}
