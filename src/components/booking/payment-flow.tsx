"use client";

import { ArrowRight, CalendarX, MessageCircle } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";

import { CountdownTimer } from "@/components/booking/countdown-timer";
import { ReceiptUpload } from "@/components/booking/receipt-upload";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * C2 · Pago: countdown on top, payment info (children) and the receipt step.
 * When the time runs out the screen switches to "El horario se liberó".
 */
export function PaymentFlow({
  bookingId,
  userId,
  expiresAt,
  totalMinutes,
  serverNowMs,
  summary,
  helpHref,
  children,
}: {
  bookingId: string;
  userId: string;
  expiresAt: string | null;
  totalMinutes: number;
  serverNowMs: number;
  summary: React.ReactNode;
  /** wa.me link with the booking code, or null without a court WhatsApp. */
  helpHref: string | null;
  children: React.ReactNode;
}) {
  const [expired, setExpired] = useState(expiresAt ? Date.parse(expiresAt) <= serverNowMs : false);
  const onExpire = useCallback(() => setExpired(true), []);

  if (expired) return <ReleasedNotice />;

  return (
    <>
      {expiresAt && (
        <CountdownTimer expiresAt={expiresAt} totalMinutes={totalMinutes} serverNowMs={serverNowMs} onExpire={onExpire} />
      )}
      {summary}
      {children}
      <section className="flex flex-col gap-3.5 rounded-2xl bg-white px-4 pt-[18px] pb-4 shadow-card" aria-labelledby="receipt-heading">
        <h2 id="receipt-heading" className="font-display text-2xl leading-[1.05] text-ink-900">
          2 · Sube tu comprobante
        </h2>
        <ReceiptUpload bookingId={bookingId} userId={userId} redirectTo={`/reservar/${bookingId}/pago`} />
      </section>
      {helpHref && (
        <a
          href={helpHref}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-11 items-center justify-center gap-2 rounded-2xl px-4 py-2 text-center text-sm text-ink-700"
        >
          <MessageCircle className="size-4 shrink-0 text-green-700" aria-hidden />
          <span>
            ¿Problemas para pagar? <span className="font-semibold text-green-700 underline underline-offset-2">Escríbenos por WhatsApp</span>
          </span>
        </a>
      )}
    </>
  );
}

export function ReleasedNotice() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl bg-white px-6 py-10 text-center shadow-card">
      <span className="flex size-12 items-center justify-center rounded-full bg-amber-100 text-state-pending-ink">
        <CalendarX className="size-6" aria-hidden />
      </span>
      <h2 className="font-display text-2xl leading-[1.05] text-ink-900">El horario se liberó</h2>
      <p className="max-w-xs text-sm text-ink-500">
        Pasó el tiempo para subir el comprobante y la reserva se canceló. Si todavía quieres jugar, vuelve a
        reservar.
      </p>
      <Link href="/reservar" className={cn(buttonVariants({ size: "xl" }), "mt-2 w-full")}>
        Volver a reservar <ArrowRight aria-hidden />
      </Link>
    </div>
  );
}
