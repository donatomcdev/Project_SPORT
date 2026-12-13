"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import {
  calculateBookingPrice,
  cancelBooking,
  createBooking,
  submitReceipt,
  type BookingPrice,
  type RpcResult,
} from "@/lib/rpc/bookings";
import { createClient } from "@/lib/supabase/server";

const rangeSchema = z
  .object({ starts: z.iso.datetime(), ends: z.iso.datetime() })
  .refine((r) => Date.parse(r.ends) > Date.parse(r.starts), { message: "El horario no es válido." });

const INVALID: RpcResult<never> = { data: null, error: "El horario elegido no es válido." };

/** Price summary for the selected range (the UI never computes prices). */
export async function quoteBooking(starts: string, ends: string): Promise<RpcResult<BookingPrice>> {
  const parsed = rangeSchema.safeParse({ starts, ends });
  if (!parsed.success) return INVALID;
  const supabase = await createClient();
  return calculateBookingPrice(supabase, parsed.data.starts, parsed.data.ends);
}

/** Creates the booking through the RPC; returns its id so the UI can go to the payment step. */
export async function reserveBooking(
  starts: string,
  ends: string,
): Promise<RpcResult<{ id: string; status: string }>> {
  const parsed = rangeSchema.safeParse({ starts, ends });
  if (!parsed.success) return INVALID;
  const supabase = await createClient();
  const result = await createBooking(supabase, parsed.data.starts, parsed.data.ends);
  if (result.data) {
    revalidatePath("/reservar");
    revalidatePath("/mis-reservas");
  }
  return result;
}

const idSchema = z.uuid();

/** Called after the browser uploaded the file to receipts/{uid}/…; confirms the booking. */
export async function confirmReceipt(
  bookingId: string,
  receiptPath: string,
): Promise<RpcResult<{ id: string; status: string }>> {
  if (!idSchema.safeParse(bookingId).success || typeof receiptPath !== "string") {
    return { data: null, error: "Reserva no encontrada" };
  }
  const supabase = await createClient();
  const result = await submitReceipt(supabase, bookingId, receiptPath);
  if (result.data) {
    revalidatePath("/mis-reservas");
    revalidatePath(`/reservar/${bookingId}/pago`);
  }
  return result;
}

/** Customer cancellation (RN-12). */
export async function cancelMyBooking(
  bookingId: string,
): Promise<RpcResult<{ id: string; depositRetained: boolean }>> {
  if (!idSchema.safeParse(bookingId).success) return { data: null, error: "Reserva no encontrada" };
  const supabase = await createClient();
  const result = await cancelBooking(supabase, bookingId);
  if (result.data) {
    revalidatePath("/mis-reservas");
    revalidatePath("/reservar");
  }
  return result;
}
