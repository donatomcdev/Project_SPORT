"use client";

import { ArrowRight, CalendarX } from "lucide-react";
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
  children,
}: {
  bookingId: string;
  userId: string;
  expiresAt: string | null;
  totalMinutes: number;
  serverNowMs: number;
  summary: React.ReactNode;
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
        <ReceiptUpload bookingId={bookingId} userId={userId} />
      </section>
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
