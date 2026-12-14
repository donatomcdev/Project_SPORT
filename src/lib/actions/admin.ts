"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireAdmin, requireStaff } from "@/lib/auth/session";
import { isValidBolivianMobile, toStoredPhone } from "@/lib/phone";
import {
  createManualBooking,
  deleteCustomer,
  markNoShow,
  markRefunded,
  registerPayment,
  reviewReceipt,
  setCustomerBlocked,
  setUserRole,
  staffCancelBooking,
} from "@/lib/rpc/admin";
import type { RpcResult } from "@/lib/rpc/bookings";
import { createClient } from "@/lib/supabase/server";
import { searchProfiles, type CustomerItem } from "@/lib/data/admin";

/*
 * Staff mutations. Every action checks the role on the server first
 * (CLAUDE.md rule 5) and the RPC checks it again in the database.
 */

type Result = RpcResult<{ id: string }>;
const INVALID: Result = { data: null, error: "Revisa los datos." };
const uuid = z.uuid();

function refresh(bookingId?: string) {
  revalidatePath("/admin", "layout");
  if (bookingId) revalidatePath(`/admin/reservas/${bookingId}`);
}

const manualSchema = z
  .object({
    starts: z.iso.datetime(),
    ends: z.iso.datetime(),
    customerId: z.uuid().optional(),
    guestName: z.string().trim().max(80).optional(),
    guestPhone: z.string().trim().optional(),
    depositPaid: z.boolean(),
    notes: z.string().trim().max(300).optional(),
  })
  .refine((v) => v.customerId || (v.guestName && v.guestName.length >= 2), {
    message: "Elige un cliente o escribe el nombre del invitado.",
  })
  .refine((v) => !v.guestPhone || isValidBolivianMobile(v.guestPhone), {
    message: "El celular debe tener 8 dígitos y empezar con 6 o 7.",
  });

export async function createManualBookingAction(input: z.input<typeof manualSchema>): Promise<Result> {
  await requireStaff();
  const parsed = manualSchema.safeParse(input);
  if (!parsed.success) return { data: null, error: parsed.error.issues[0]?.message ?? INVALID.error! };
  const v = parsed.data;
  const supabase = await createClient();
  const result = await createManualBooking(supabase, {
    starts: v.starts,
    ends: v.ends,
    customerId: v.customerId,
    guestName: v.customerId ? undefined : v.guestName,
    guestPhone: v.customerId || !v.guestPhone ? undefined : toStoredPhone(v.guestPhone),
    depositPaid: v.depositPaid,
    notes: v.notes || undefined,
  });
  if (result.data) refresh();
  return result;
}

export async function cancelBookingAsStaff(bookingId: string, retainDeposit: boolean, note?: string): Promise<Result> {
  await requireStaff();
  if (!uuid.safeParse(bookingId).success) return INVALID;
  const supabase = await createClient();
  const result = await staffCancelBooking(supabase, bookingId, retainDeposit, note?.trim() || undefined);
  if (result.data) refresh(bookingId);
  return result;
}

export async function registerPaymentAction(bookingId: string, amount: number): Promise<Result> {
  await requireStaff();
  if (!uuid.safeParse(bookingId).success || !(amount > 0)) return INVALID;
  const supabase = await createClient();
  const result = await registerPayment(supabase, bookingId, Math.round(amount * 100) / 100);
  if (result.data) refresh(bookingId);
  return result;
}

export async function markNoShowAction(bookingId: string, noShow: boolean): Promise<Result> {
  await requireStaff();
  if (!uuid.safeParse(bookingId).success) return INVALID;
  const supabase = await createClient();
  const result = await markNoShow(supabase, bookingId, noShow);
  if (result.data) refresh(bookingId);
  return result;
}

export async function markRefundedAction(bookingId: string): Promise<Result> {
  await requireStaff();
  if (!uuid.safeParse(bookingId).success) return INVALID;
  const supabase = await createClient();
  const result = await markRefunded(supabase, bookingId);
  if (result.data) refresh(bookingId);
  return result;
}

export async function reviewReceiptAction(bookingId: string, approve: boolean, note?: string): Promise<Result> {
  await requireStaff();
  if (!uuid.safeParse(bookingId).success) return INVALID;
  if (!approve && !note?.trim()) return { data: null, error: "Escribe el motivo del rechazo." };
  const supabase = await createClient();
  const result = await reviewReceipt(supabase, bookingId, approve, note?.trim() || undefined);
  if (result.data) refresh(bookingId);
  return result;
}

export async function setCustomerBlockedAction(userId: string, blocked: boolean): Promise<Result> {
  await requireStaff();
  if (!uuid.safeParse(userId).success) return INVALID;
  const supabase = await createClient();
  const result = await setCustomerBlocked(supabase, userId, blocked);
  if (result.data) refresh();
  return result;
}

export async function setEmployeeAction(userId: string, employee: boolean): Promise<Result> {
  await requireAdmin();
  if (!uuid.safeParse(userId).success) return INVALID;
  const supabase = await createClient();
  const result = await setUserRole(supabase, userId, employee ? "employee" : "customer");
  if (result.data) refresh();
  return result;
}

/** Deletes a customer's account (admin only) and goes back to the customer list. */
export async function deleteCustomerAction(userId: string): Promise<RpcResult<true>> {
  await requireAdmin();
  if (!uuid.safeParse(userId).success) return { data: null, error: "Revisa los datos." };
  const supabase = await createClient();
  const result = await deleteCustomer(supabase, userId);
  if (result.error !== null) return result;
  refresh();
  redirect("/admin/clientes");
}

/** Make an employee a second administrator, or back to employee (admin only; the DB refuses self-demotion). */
export async function setAdminAction(userId: string, admin: boolean): Promise<Result> {
  await requireAdmin();
  if (!uuid.safeParse(userId).success) return INVALID;
  const supabase = await createClient();
  const result = await setUserRole(supabase, userId, admin ? "admin" : "employee");
  if (result.data) refresh();
  return result;
}

/** Customer search for the manual booking and employees forms. */
export async function searchCustomersAction(query: string): Promise<CustomerItem[]> {
  await requireStaff();
  if (query.trim().length < 2) return [];
  return searchProfiles({ query, limit: 8 });
}
