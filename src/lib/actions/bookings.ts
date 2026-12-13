"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import {
  calculateBookingPrice,
  createBooking,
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
