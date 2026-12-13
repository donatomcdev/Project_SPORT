/** Pure helpers to present a customer's bookings (labels, tabs, cancellation warning). */

export type BookingStatus = "pending" | "confirmed" | "cancelled";
export type ReceiptReview = "not_uploaded" | "pending_review" | "approved" | "rejected";
export type CancelReason = "customer" | "staff" | "expired" | "invalid_receipt";

export type BookingSummary = {
  id: string;
  code: string;
  startsAt: string;
  endsAt: string;
  status: BookingStatus;
  receiptReview: ReceiptReview;
  totalPrice: number;
  depositAmount: number;
  amountPaid: number;
  expiresAt: string | null;
  cancelReason: CancelReason | null;
  depositRetained: boolean;
  noShow: boolean;
};

export type BadgeTone = "pending" | "confirmed" | "review" | "cancelled" | "noshow";
export type StatusBadge = { label: string; tone: BadgeTone };

const CANCEL_REASON_LABELS: Record<CancelReason, string> = {
  customer: "Cancelada por ti",
  staff: "Cancelada por la administración",
  expired: "Se venció el plazo de pago",
  invalid_receipt: "Comprobante rechazado",
};

/** Badges for a booking card (CLAUDE.md: pending = amber, confirmed = green, review = blue…). */
export function statusBadges(b: BookingSummary): StatusBadge[] {
  const badges: StatusBadge[] = [];
  if (b.status === "pending") badges.push({ label: "Pendiente de pago", tone: "pending" });
  else if (b.status === "cancelled") badges.push({ label: "Cancelada", tone: "cancelled" });
  else if (b.receiptReview === "pending_review") badges.push({ label: "Comprobante por revisar", tone: "review" });
  else badges.push({ label: "Confirmada", tone: "confirmed" });
  if (b.noShow) badges.push({ label: "No asistió", tone: "noshow" });
  return badges;
}

export function cancelReasonLabel(reason: CancelReason | null): string | null {
  return reason ? CANCEL_REASON_LABELS[reason] : null;
}

/** Upcoming = not cancelled and not finished yet. Everything else goes to the history tab. */
export function isUpcoming(b: BookingSummary, nowMs: number): boolean {
  if (b.status === "cancelled") return false;
  if (b.status === "pending" && b.expiresAt && Date.parse(b.expiresAt) <= nowMs) return false;
  return Date.parse(b.endsAt) > nowMs;
}

/** A pending booking whose payment window is still open. */
export function isAwaitingPayment(b: BookingSummary, nowMs: number): boolean {
  return b.status === "pending" && (!b.expiresAt || Date.parse(b.expiresAt) > nowMs);
}

/** The customer can cancel until the booking starts (RN-12). */
export function canCustomerCancel(b: BookingSummary, nowMs: number): boolean {
  return b.status !== "cancelled" && Date.parse(b.startsAt) > nowMs;
}

/**
 * Whether cancelling now would keep the deposit (RN-12). Only used to warn the
 * customer: cancel_booking takes the final decision in the database.
 */
export function isLateCancellation(
  b: BookingSummary,
  nowMs: number,
  freeCancelHours: number,
): boolean {
  const paid = b.receiptReview === "pending_review" || b.receiptReview === "approved" || b.amountPaid > 0;
  return paid && Date.parse(b.startsAt) - nowMs < freeCancelHours * 3_600_000;
}

/** What has been paid (or sent) and what is left to pay at the court. */
export function paymentLine(b: BookingSummary): { label: string; paid: number; balance: number } {
  const sent = b.receiptReview === "pending_review" || b.receiptReview === "approved";
  const paid = b.amountPaid > 0 ? b.amountPaid : sent ? b.depositAmount : 0;
  const balance = Math.max(0, Math.round((b.totalPrice - paid) * 100) / 100);
  if (b.status === "pending") return { label: "Adelanto a pagar", paid: b.depositAmount, balance: b.totalPrice - b.depositAmount };
  if (b.amountPaid > 0) return { label: "Adelanto pagado", paid, balance };
  if (sent) return { label: "Adelanto enviado", paid, balance };
  return { label: "Total a pagar en la cancha", paid: 0, balance: b.totalPrice };
}

/** "07:15" from milliseconds (never negative). */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
