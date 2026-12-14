import { CalendarCheck, CircleCheck, CircleX, FileUp, Phone, Wallet } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BackHeader } from "@/components/admin/back-header";
import { BookingActions } from "@/components/admin/booking-actions";
import { ReceiptPreview } from "@/components/admin/receipt-preview";
import { ReceiptReviewButtons } from "@/components/admin/receipt-review";
import { WhatsAppMenu } from "@/components/admin/whatsapp-menu";
import { Avatar } from "@/components/profile/avatar";
import { StatusBadge } from "@/components/booking/status-badge";
import { eventLabel } from "@/lib/admin/events";
import { requireStaff } from "@/lib/auth/session";
import { formatDuration } from "@/lib/booking/durations";
import { cancelReasonLabel, paymentLine, statusBadges } from "@/lib/booking/status";
import { getBookingDetail } from "@/lib/data/admin";
import { getCourtInfo } from "@/lib/data/court";
import { formatLaPaz, formatTimeLaPaz } from "@/lib/dates";
import { formatBs } from "@/lib/money";
import { formatPhone } from "@/lib/phone";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Detalle de reserva" };

const SOURCE_LABELS = { online: "Reserva online", manual: "Reserva manual", recurring: "Reserva fija" } as const;

/** A2 · booking detail for staff (RF-12). */
export default function BookingDetailPage({ params }: PageProps<"/admin/reservas/[id]">) {
  return (
    <Suspense fallback={<div className="m-4 h-96 animate-pulse rounded-2xl bg-white" />}>
      <BookingDetail params={params} />
    </Suspense>
  );
}

async function BookingDetail({ params }: Pick<PageProps<"/admin/reservas/[id]">, "params">) {
  await requireStaff();
  const { id } = await params;
  const [b, court] = await Promise.all([getBookingDetail(id), getCourtInfo()]);
  if (!b) notFound();

  const nowMs = new Date().getTime();
  const pay = paymentLine(b);
  const minutes = (Date.parse(b.endsAt) - Date.parse(b.startsAt)) / 60_000;
  const night = formatTimeLaPaz(b.startsAt) >= court.nightStartsAt.slice(0, 5);
  const rate = night ? court.nightRate : court.dayRate;
  const dateKey = formatLaPaz(b.startsAt, "yyyy-MM-dd");

  return (
    <>
      <BackHeader href={`/admin?d=${dateKey}`} title={`Reserva ${b.code}`}>
        <span className="flex flex-wrap gap-1.5">
          {statusBadges(b).map((badge) => (
            <StatusBadge key={badge.label} badge={badge} />
          ))}
        </span>
      </BackHeader>

      <div className="grid gap-3 px-4 pt-4 lg:grid-cols-2 lg:items-start lg:px-8">
        {/* On phones the columns dissolve so the actions come right after the customer. */}
        <div className="flex flex-col gap-3 max-lg:contents">
          <Card className="max-lg:order-1">
            <div className="flex items-center gap-3">
              <Avatar url={b.customer?.avatar_url} name={b.name} className="size-12 bg-pitch-900 font-semibold text-fire-yellow" />
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-[17px] font-semibold text-ink-900">{b.name}</span>
                <span className="text-xs text-ink-500">
                  {b.phone ? formatPhone(b.phone) : "Sin celular"}
                  {b.customer ? ` · ${b.customer.no_show_count} inasistencias` : " · Invitado"}
                  {b.customer?.is_blocked && " · Bloqueado"}
                </span>
              </div>
            </div>
            {b.phone && (
              <div className="grid grid-cols-2 gap-2.5">
                <WhatsAppMenu
                  phone={b.phone}
                  info={{
                    name: b.name,
                    courtName: court.name,
                    startsAt: b.startsAt,
                    endsAt: b.endsAt,
                    code: b.code,
                    balance: pay.balance,
                    reason: b.cancelNote,
                  }}
                />
                <a
                  href={`tel:+${b.phone}`}
                  className="flex h-13 items-center justify-center gap-2 rounded-lg border-[1.5px] border-ink-200 bg-white text-[15px] font-semibold text-ink-900"
                >
                  <Phone className="size-[18px]" aria-hidden /> Llamar
                </a>
              </div>
            )}
          </Card>

          <Card title="Turno" className="max-lg:order-3">
            <dl className="flex flex-col gap-2.5 text-sm">
              <Row label="Fecha"><span className="capitalize">{formatLaPaz(b.startsAt, "EEEE d 'de' MMMM")}</span></Row>
              <Row label="Horario">
                {formatTimeLaPaz(b.startsAt)} – {formatTimeLaPaz(b.endsAt)} ({formatDuration(minutes)})
              </Row>
              <Row label="Tarifa">{night ? "Nocturna" : "Diurna"} · {formatBs(rate)} / h</Row>
              <Row label="Origen">{SOURCE_LABELS[b.source]}</Row>
              {b.status === "cancelled" && (
                <Row label="Cancelación">
                  {cancelReasonLabel(b.cancelReason) ?? "Cancelada"}
                  {b.depositRetained ? " · adelanto retenido" : ""}
                </Row>
              )}
              {b.notes && <Row label="Nota">{b.notes}</Row>}
            </dl>
          </Card>

          <Card title="Pagos" className="max-lg:order-4">
            <dl className="flex flex-col gap-2.5 text-sm">
              <Row label="Total">{formatBs(b.totalPrice)}</Row>
              <Row label="Adelanto" valueClass={b.amountPaid >= b.depositAmount ? "text-state-confirmed" : "text-state-pending-ink"}>
                {formatBs(b.depositAmount)} · {b.amountPaid >= b.depositAmount ? "cobrado" : "sin cobrar"}
              </Row>
              <Row label="Pagado">{formatBs(b.amountPaid)}</Row>
              {b.status !== "cancelled" && (
                <Row label="Saldo en la cancha" valueClass="text-fire-orange text-base">{formatBs(pay.balance)}</Row>
              )}
              {b.refundDue > 0 && <Row label="Devolución pendiente" valueClass="text-state-noshow-ink">{formatBs(b.refundDue)}</Row>}
              {b.refundedAmount > 0 && <Row label="Devuelto">{formatBs(b.refundedAmount)}</Row>}
            </dl>
          </Card>
        </div>

        <div className="flex flex-col gap-3 max-lg:contents">
          <div className="max-lg:order-2 has-[>div:empty]:hidden">
            <BookingActions
              bookingId={b.id}
              status={b.status}
              started={Date.parse(b.startsAt) <= nowMs}
              noShow={b.noShow}
              balance={pay.balance}
              amountPaid={b.amountPaid}
              refundDue={b.refundDue}
            />
          </div>

          {(b.receiptUrl || b.receiptReview !== "not_uploaded") && (
            <Card
              title="Comprobante"
              className="max-lg:order-5"
              aside={
                b.receiptReview === "approved"
                  ? `Aprobado${b.reviewedBy ? ` por ${b.reviewedBy}` : ""}`
                  : b.receiptReview === "rejected"
                    ? "Rechazado"
                    : b.receiptReview === "pending_review"
                      ? "Por revisar"
                      : undefined
              }
              asideClass={b.receiptReview === "rejected" ? "text-state-noshow-ink" : b.receiptReview === "pending_review" ? "text-state-review-ink" : "text-state-confirmed"}
            >
              <ReceiptPreview url={b.receiptUrl} isPdf={b.receiptIsPdf} />
              {b.reviewNote && <p className="text-sm text-ink-700">Motivo: {b.reviewNote}</p>}
              {b.receiptReview === "pending_review" && <ReceiptReviewButtons bookingId={b.id} deposit={b.depositAmount} />}
            </Card>
          )}

          <Card title="Bitácora" className="max-lg:order-6">
            <ol className="flex flex-col gap-3">
              {b.events.map((e) => (
                <li key={e.id} className="flex gap-3">
                  <EventIcon event={e.event} />
                  <div className="flex flex-col">
                    <span className="text-sm text-ink-900">{eventLabel(e.event, e.data, e.actor)}</span>
                    <span className="text-xs text-ink-500">{formatLaPaz(e.createdAt, "d MMM · HH:mm")}</span>
                  </div>
                </li>
              ))}
              {b.events.length === 0 && <li className="text-sm text-ink-500">Sin movimientos.</li>}
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}

function EventIcon({ event }: { event: string }) {
  const Icon =
    event === "created" ? CalendarCheck
    : event === "receipt_uploaded" ? FileUp
    : event === "payment_registered" || event === "refunded" ? Wallet
    : event === "cancelled" || event === "receipt_rejected" || event === "expired" || event === "no_show" ? CircleX
    : CircleCheck;
  const bad = Icon === CircleX;
  return (
    <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full", bad ? "bg-red-50 text-state-noshow-ink" : "bg-green-50 text-green-700")}>
      <Icon className="size-4" aria-hidden />
    </span>
  );
}

function Card({
  title,
  aside,
  asideClass,
  className,
  children,
}: {
  title?: string;
  aside?: string;
  asideClass?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("flex flex-col gap-3.5 rounded-2xl bg-white p-4 shadow-card", className)}>
      {title && (
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-xs text-ink-500 not-italic">{title}</h2>
          {aside && <span className={cn("text-xs font-semibold", asideClass)}>{aside}</span>}
        </div>
      )}
      {children}
    </section>
  );
}

function Row({ label, valueClass, children }: { label: string; valueClass?: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-ink-700">{label}</dt>
      <dd className={cn("text-right font-semibold text-ink-900", valueClass)}>{children}</dd>
    </div>
  );
}
