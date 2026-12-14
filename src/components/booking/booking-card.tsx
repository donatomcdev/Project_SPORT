import Link from "next/link";

import { CancelBookingDialog } from "@/components/booking/cancel-booking-dialog";
import { SaveTicketButton } from "@/components/booking/save-ticket-button";
import { StatusBadge } from "@/components/booking/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { formatDuration } from "@/lib/booking/durations";
import {
  canCustomerCancel,
  cancelReasonLabel,
  isAwaitingPayment,
  isLateCancellation,
  paymentLine,
  statusBadges,
  type BookingSummary,
} from "@/lib/booking/status";
import { formatLaPaz, formatTimeLaPaz } from "@/lib/dates";
import { formatBs } from "@/lib/money";
import { cn } from "@/lib/utils";

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** C3 · BookingCard: date tile, time, status, amounts and the next action. */
export function BookingCard({
  booking: b,
  nowMs,
  freeCancelHours,
}: {
  booking: BookingSummary;
  nowMs: number;
  freeCancelHours: number;
}) {
  const minutes = Math.round((Date.parse(b.endsAt) - Date.parse(b.startsAt)) / 60_000);
  const awaiting = isAwaitingPayment(b, nowMs);
  const cancellable = canCustomerCancel(b, nowMs) && !(b.status === "pending" && !awaiting);
  const pay = paymentLine(b);
  const reason = b.status === "cancelled" ? cancelReasonLabel(b.cancelReason) : null;
  const time = `${formatTimeLaPaz(b.startsAt)} – ${formatTimeLaPaz(b.endsAt)}`;

  return (
    <article className={cn("flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-card", b.status === "cancelled" && "opacity-80")}>
      <div className="flex items-start gap-3">
        <div className="flex h-[60px] w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-pitch-900">
          <span className="font-display text-[13px] leading-[1.2] text-fire-yellow not-italic">
            {formatLaPaz(b.startsAt, "MMM").replace(".", "")}
          </span>
          <span className="font-display text-[32px] leading-none text-white">{formatLaPaz(b.startsAt, "d")}</span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="text-base leading-[1.35] font-semibold text-ink-900">{time}</p>
          <p className="text-xs leading-[1.4] text-ink-500">
            {capitalize(formatLaPaz(b.startsAt, "EEEE"))} · {formatDuration(minutes)} · Código {b.code}
          </p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {statusBadges(b).map((badge) => (
              <StatusBadge key={badge.label} badge={badge} />
            ))}
          </div>
          {reason && <p className="mt-1 text-xs text-ink-500">{reason}{b.depositRetained ? " · adelanto retenido" : ""}</p>}
        </div>
      </div>

      {b.status !== "cancelled" && (
        <>
          <div className="h-px bg-ink-200" />
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs leading-[1.4] text-ink-500">{pay.label}</p>
              <p className="text-sm leading-[1.35] font-semibold text-ink-900">
                {b.status === "pending" ? formatBs(pay.paid) : pay.paid > 0 ? `${formatBs(pay.paid)} · saldo ${formatBs(pay.balance)}` : formatBs(pay.balance)}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              {awaiting && (
                <Link
                  href={`/reservar/${b.id}/pago`}
                  className={cn(buttonVariants(), "h-11 rounded-full px-4 text-sm font-semibold")}
                >
                  Pagar
                </Link>
              )}
              {cancellable && (
                <CancelBookingDialog
                  bookingId={b.id}
                  when={`${capitalize(formatLaPaz(b.startsAt, "EEEE d 'de' MMMM"))} · ${time}`}
                  late={isLateCancellation(b, nowMs, freeCancelHours)}
                  deposit={b.depositAmount}
                  freeCancelHours={freeCancelHours}
                  pending={b.status === "pending"}
                />
              )}
            </div>
          </div>
          {b.status === "confirmed" && <SaveTicketButton bookingId={b.id} code={b.code} />}
        </>
      )}
    </article>
  );
}
