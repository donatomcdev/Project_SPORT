import { ArrowRight, CheckCircle2, ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BankCard, QrCard } from "@/components/booking/payment-info";
import { PaymentFlow, ReleasedNotice } from "@/components/booking/payment-flow";
import { buttonVariants } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { formatDuration } from "@/lib/booking/durations";
import type { BookingSummary } from "@/lib/booking/status";
import { getMyBooking } from "@/lib/data/bookings";
import { getCourtInfo } from "@/lib/data/court";
import { formatLaPaz, formatTimeLaPaz } from "@/lib/dates";
import { formatBs } from "@/lib/money";
import { cn } from "@/lib/utils";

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
    return booking.cancelReason === "expired" ? <ReleasedNotice /> : <Done booking={booking} cancelled />;
  }
  if (booking.status === "confirmed") return <Done booking={booking} />;

  return (
    <PaymentFlow
      bookingId={booking.id}
      userId={session.id}
      expiresAt={booking.expiresAt}
      totalMinutes={court.pendingExpiryMinutes}
      serverNowMs={nowMs}
      summary={summary}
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

function Done({ booking: b, cancelled }: { booking: BookingSummary; cancelled?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl bg-white px-6 py-10 text-center shadow-card">
      <CheckCircle2 className={cn("size-12", cancelled ? "text-ink-300" : "text-green-700")} aria-hidden />
      <h2 className="font-display text-2xl leading-[1.05] text-ink-900">
        {cancelled ? "Reserva cancelada" : "Reserva confirmada"}
      </h2>
      <p className="text-sm text-ink-500">{when(b)} · Código {b.code}</p>
      <Link href="/mis-reservas" className={cn(buttonVariants({ size: "xl" }), "mt-2 w-full")}>
        Ver mis reservas <ArrowRight aria-hidden />
      </Link>
    </div>
  );
}
