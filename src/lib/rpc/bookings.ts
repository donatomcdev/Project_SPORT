import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";

type Client = SupabaseClient<Database>;
export type RpcResult<T> = { data: T; error: null } | { data: null; error: string };

export type AvailabilitySlot = {
  start: string;
  end: string;
  isAvailable: boolean;
  pricePerHour: number;
  isNight: boolean;
  hasPromotion: boolean;
};

export type BookingPrice = { total: number; deposit: number; balance: number; promotionId: string | null };

const GENERIC_ERROR = "No pudimos completar la operación. Inténtalo de nuevo.";

/** Postgres raises Spanish messages from the RPCs; pass them through as they are. */
function message(error: { message?: string } | null): string {
  return error?.message?.trim() || GENERIC_ERROR;
}

/** RPC get_availability: 30-min blocks of a La Paz date ("yyyy-MM-dd"). */
export async function getAvailability(
  supabase: Client,
  dateKey: string,
): Promise<RpcResult<AvailabilitySlot[]>> {
  const { data, error } = await supabase.rpc("get_availability", { p_date: dateKey });
  if (error) return { data: null, error: message(error) };
  return {
    data: (data ?? []).map((s) => ({
      start: new Date(s.slot_start).toISOString(),
      end: new Date(s.slot_end).toISOString(),
      isAvailable: s.is_available,
      pricePerHour: Number(s.price_per_hour),
      isNight: s.is_night,
      hasPromotion: s.has_promotion,
    })),
    error: null,
  };
}

/** RPC calculate_booking_price: total and deposit decided by the database. */
export async function calculateBookingPrice(
  supabase: Client,
  starts: string,
  ends: string,
): Promise<RpcResult<BookingPrice>> {
  const { data, error } = await supabase.rpc("calculate_booking_price", {
    p_starts: starts,
    p_ends: ends,
  });
  const row = data?.[0];
  if (error || !row) return { data: null, error: message(error) };
  const total = Number(row.total);
  const deposit = Number(row.deposit);
  return {
    data: { total, deposit, balance: Math.round((total - deposit) * 100) / 100, promotionId: row.promotion_id },
    error: null,
  };
}

/** RPC create_booking: the database validates hours, overlaps and the customer's status. */
export async function createBooking(
  supabase: Client,
  starts: string,
  ends: string,
): Promise<RpcResult<{ id: string; status: string }>> {
  const { data, error } = await supabase.rpc("create_booking", { p_starts: starts, p_ends: ends });
  if (error || !data) return { data: null, error: message(error) };
  return { data: { id: data.id, status: data.status }, error: null };
}

/** RPC submit_receipt: registers the uploaded receipt and confirms the booking (RN-10). */
export async function submitReceipt(
  supabase: Client,
  bookingId: string,
  receiptPath: string,
): Promise<RpcResult<{ id: string; status: string }>> {
  const { data, error } = await supabase.rpc("submit_receipt", {
    p_booking_id: bookingId,
    p_receipt_path: receiptPath,
  });
  if (error || !data) return { data: null, error: message(error) };
  return { data: { id: data.id, status: data.status }, error: null };
}

/** RPC cancel_booking: the database decides whether the deposit is kept (RN-12). */
export async function cancelBooking(
  supabase: Client,
  bookingId: string,
): Promise<RpcResult<{ id: string; depositRetained: boolean }>> {
  const { data, error } = await supabase.rpc("cancel_booking", { p_booking_id: bookingId });
  if (error || !data) return { data: null, error: message(error) };
  return { data: { id: data.id, depositRetained: data.deposit_retained }, error: null };
}
