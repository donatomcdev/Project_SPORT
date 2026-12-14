import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";

import type { RpcResult } from "./bookings";

type Client = SupabaseClient<Database>;
type Ok = RpcResult<{ id: string }>;

const GENERIC_ERROR = "No pudimos completar la operación. Inténtalo de nuevo.";

function done(data: { id: string } | null, error: { message?: string } | null): Ok {
  if (error || !data) return { data: null, error: error?.message?.trim() || GENERIC_ERROR };
  return { data: { id: data.id }, error: null };
}

/** RPC create_manual_booking (RN-17): confirmed right away, no 30-day limit. */
export async function createManualBooking(
  supabase: Client,
  args: {
    starts: string;
    ends: string;
    customerId?: string;
    guestName?: string;
    guestPhone?: string;
    depositPaid: boolean;
    notes?: string;
  },
): Promise<Ok> {
  const { data, error } = await supabase.rpc("create_manual_booking", {
    p_starts: args.starts,
    p_ends: args.ends,
    p_customer_id: args.customerId,
    p_guest_name: args.guestName,
    p_guest_phone: args.guestPhone,
    p_deposit_paid: args.depositPaid,
    p_notes: args.notes,
  });
  return done(data, error);
}

/** RPC cancel_booking as staff: chooses whether the deposit is kept (RN-13). */
export async function staffCancelBooking(
  supabase: Client,
  bookingId: string,
  retainDeposit: boolean,
  note?: string,
): Promise<Ok> {
  const { data, error } = await supabase.rpc("cancel_booking", {
    p_booking_id: bookingId,
    p_retain_deposit: retainDeposit,
    p_note: note,
  });
  return done(data, error);
}

export async function registerPayment(supabase: Client, bookingId: string, amount: number, note?: string): Promise<Ok> {
  const { data, error } = await supabase.rpc("register_payment", { p_booking_id: bookingId, p_amount: amount, p_note: note });
  return done(data, error);
}

export async function markNoShow(supabase: Client, bookingId: string, noShow: boolean): Promise<Ok> {
  const { data, error } = await supabase.rpc("mark_no_show", { p_booking_id: bookingId, p_no_show: noShow });
  return done(data, error);
}

export async function markRefunded(supabase: Client, bookingId: string): Promise<Ok> {
  const { data, error } = await supabase.rpc("mark_refunded", { p_booking_id: bookingId });
  return done(data, error);
}

export async function reviewReceipt(supabase: Client, bookingId: string, approve: boolean, note?: string): Promise<Ok> {
  const { data, error } = await supabase.rpc("review_receipt", { p_booking_id: bookingId, p_approve: approve, p_note: note });
  return done(data, error);
}

export async function setCustomerBlocked(supabase: Client, userId: string, blocked: boolean): Promise<Ok> {
  const { data, error } = await supabase.rpc("set_customer_blocked", { p_user_id: userId, p_blocked: blocked });
  return done(data, error);
}

/** Deletes a customer's account; past bookings stay as "Cliente eliminado" (admin only). */
export async function deleteCustomer(supabase: Client, userId: string): Promise<RpcResult<true>> {
  const { error } = await supabase.rpc("delete_customer", { p_user_id: userId });
  return error ? { data: null, error: error.message } : { data: true, error: null };
}

export async function setUserRole(supabase: Client, userId: string, role: "admin" | "employee" | "customer"): Promise<Ok> {
  const { data, error } = await supabase.rpc("set_user_role", { p_user_id: userId, p_role: role });
  return done(data, error);
}
