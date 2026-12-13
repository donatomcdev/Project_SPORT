import "server-only";

import type { BookingSummary } from "@/lib/booking/status";
import { createClient } from "@/lib/supabase/server";

const COLUMNS =
  "id, code, starts_at, ends_at, status, receipt_review, total_price, deposit_amount, amount_paid, expires_at, cancel_reason, deposit_retained, no_show";

type Row = {
  id: string;
  code: string;
  starts_at: string;
  ends_at: string;
  status: BookingSummary["status"];
  receipt_review: BookingSummary["receiptReview"];
  total_price: number;
  deposit_amount: number;
  amount_paid: number;
  expires_at: string | null;
  cancel_reason: BookingSummary["cancelReason"];
  deposit_retained: boolean;
  no_show: boolean;
};

function toSummary(r: Row): BookingSummary {
  return {
    id: r.id,
    code: r.code,
    startsAt: new Date(r.starts_at).toISOString(),
    endsAt: new Date(r.ends_at).toISOString(),
    status: r.status,
    receiptReview: r.receipt_review,
    totalPrice: Number(r.total_price),
    depositAmount: Number(r.deposit_amount),
    amountPaid: Number(r.amount_paid),
    expiresAt: r.expires_at ? new Date(r.expires_at).toISOString() : null,
    cancelReason: r.cancel_reason,
    depositRetained: r.deposit_retained,
    noShow: r.no_show,
  };
}

/** The signed-in customer's bookings (RLS only returns their own), newest start first. */
export async function getMyBookings(userId: string): Promise<BookingSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookings")
    .select(COLUMNS)
    .eq("customer_id", userId)
    .order("starts_at", { ascending: false })
    .limit(100);
  if (error) throw new Error(`No se pudieron leer tus reservas: ${error.message}`);
  return (data ?? []).map((r) => toSummary(r as Row));
}

/** One of the customer's bookings, or null if it does not exist or is not theirs. */
export async function getMyBooking(userId: string, bookingId: string): Promise<BookingSummary | null> {
  if (!/^[0-9a-f-]{36}$/i.test(bookingId)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("bookings")
    .select(COLUMNS)
    .eq("id", bookingId)
    .eq("customer_id", userId)
    .maybeSingle();
  return data ? toSummary(data as Row) : null;
}
