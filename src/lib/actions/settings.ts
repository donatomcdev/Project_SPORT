"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";

import { requireStaff } from "@/lib/auth/session";
import { COURT_CACHE_TAG } from "@/lib/data/court";
import { fromLaPazLocal } from "@/lib/dates";
import { isValidBolivianMobile, toStoredPhone } from "@/lib/phone";
import type { RpcResult } from "@/lib/rpc/bookings";
import { createClient } from "@/lib/supabase/server";

/*
 * Configuración (RF-15). Every action checks the staff role on the server;
 * RLS checks it again. After a change, the public court cache is refreshed
 * so Inicio, Reglas and Reservar show the new values right away.
 */

type Result<T = null> = RpcResult<T>;
const ok = <T>(data: T): Result<T> => ({ data, error: null });
const fail = (error: string): Result<never> => ({ data: null, error });

const time = z.string().regex(/^([01]\d|2[0-3]):(00|30)$/, "Usa horas en punto o y media.");
const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida.");
const id = z.uuid();

function refresh() {
  updateTag(COURT_CACHE_TAG);
  revalidatePath("/admin/configuracion");
}

function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Revisa los datos.";
}

function dbError(message: string | undefined): string {
  return message?.trim() || "No pudimos guardar los cambios. Inténtalo de nuevo.";
}

// ── Horarios (RN-03) ────────────────────────────────────────────────────────

const rangesSchema = z
  .array(z.object({ weekday: z.number().int().min(0).max(6), openTime: time, closeTime: time }))
  .max(42)
  .refine((rs) => rs.every((r) => r.closeTime > r.openTime), { message: "Cada franja debe cerrar después de abrir." });

export async function saveOpeningHours(ranges: z.input<typeof rangesSchema>): Promise<Result<number>> {
  await requireStaff();
  const parsed = rangesSchema.safeParse(ranges);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("set_opening_hours", {
    p_ranges: parsed.data.map((r) => ({ weekday: r.weekday, open_time: r.openTime, close_time: r.closeTime })),
  });
  if (error) return fail(dbError(error.message));
  refresh();
  return ok(data ?? 0);
}

// ── Bloqueos (RN-04) ────────────────────────────────────────────────────────

const blockSchema = z
  .object({
    fromDate: dateKey,
    toDate: dateKey,
    allDay: z.boolean(),
    fromTime: time.optional(),
    toTime: time.optional(),
    reason: z.string().trim().max(120).optional(),
  })
  .refine((b) => b.toDate >= b.fromDate, { message: "La fecha final debe ser igual o posterior a la inicial." })
  .refine((b) => b.allDay || (b.fromTime && b.toTime && (b.toDate > b.fromDate || b.toTime > b.fromTime)), {
    message: "Indica una franja válida.",
  });

export async function createBlock(input: z.input<typeof blockSchema>): Promise<Result> {
  const session = await requireStaff();
  const parsed = blockSchema.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const b = parsed.data;
  const startsAt = fromLaPazLocal(b.fromDate, b.allDay ? "00:00" : b.fromTime!);
  const endsAt = b.allDay
    ? new Date(fromLaPazLocal(b.toDate, "00:00").getTime() + 86_400_000)
    : fromLaPazLocal(b.toDate, b.toTime!);
  const supabase = await createClient();
  const { error } = await supabase.from("blocked_periods").insert({
    starts_at: startsAt.toISOString(),
    ends_at: endsAt.toISOString(),
    reason: b.reason || "Bloqueo",
    created_by: session.id,
  });
  if (error) return fail(dbError(error.message));
  refresh();
  revalidatePath("/reservar");
  return ok(null);
}

export async function deleteBlock(blockId: string): Promise<Result> {
  await requireStaff();
  if (!id.safeParse(blockId).success) return fail("Bloqueo no encontrado.");
  const supabase = await createClient();
  const { error } = await supabase.from("blocked_periods").delete().eq("id", blockId);
  if (error) return fail(dbError(error.message));
  refresh();
  revalidatePath("/reservar");
  return ok(null);
}

// ── Tarifas (RN-05) y promociones (RN-06) ───────────────────────────────────

const money = z.coerce.number().min(0, "El monto no puede ser negativo.").max(100000);

const ratesSchema = z.object({ dayRate: money, nightRate: money, nightStartsAt: time });

export async function saveRates(input: z.input<typeof ratesSchema>): Promise<Result> {
  await requireStaff();
  const parsed = ratesSchema.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const supabase = await createClient();
  const { error } = await supabase
    .from("settings")
    .update({
      day_rate_per_hour: parsed.data.dayRate,
      night_rate_per_hour: parsed.data.nightRate,
      night_starts_at: parsed.data.nightStartsAt,
    })
    .eq("id", 1);
  if (error) return fail(dbError(error.message));
  refresh();
  return ok(null);
}

const promoSchema = z
  .object({
    id: id.optional(),
    name: z.string().trim().min(2, "Escribe un nombre.").max(60),
    description: z.string().trim().max(160).optional(),
    pricePerHour: money,
    validFrom: dateKey,
    validUntil: dateKey.optional(),
    weekdays: z.array(z.number().int().min(0).max(6)).max(7),
    startTime: time.optional(),
    endTime: time.optional(),
  })
  .refine((p) => !p.validUntil || p.validUntil >= p.validFrom, { message: "La fecha final no puede ser anterior a la inicial." })
  .refine((p) => !p.startTime === !p.endTime, { message: "Indica la hora de inicio y de fin, o ninguna." })
  .refine((p) => !p.startTime || p.endTime! > p.startTime, { message: "La franja debe terminar después de empezar." });

export async function savePromotion(input: z.input<typeof promoSchema>): Promise<Result> {
  await requireStaff();
  const parsed = promoSchema.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const p = parsed.data;
  const row = {
    name: p.name,
    description: p.description || null,
    price_per_hour: p.pricePerHour,
    valid_from: p.validFrom,
    valid_until: p.validUntil || null,
    weekdays: p.weekdays.length && p.weekdays.length < 7 ? [...p.weekdays].sort() : null,
    start_time: p.startTime || null,
    end_time: p.endTime || null,
  };
  const supabase = await createClient();
  const { error } = p.id
    ? await supabase.from("promotions").update(row).eq("id", p.id)
    : await supabase.from("promotions").insert(row);
  if (error) return fail(dbError(error.message));
  refresh();
  return ok(null);
}

export async function setPromotionActive(promoId: string, active: boolean): Promise<Result> {
  await requireStaff();
  if (!id.safeParse(promoId).success) return fail("Promoción no encontrada.");
  const supabase = await createClient();
  const { error } = await supabase.from("promotions").update({ is_active: active }).eq("id", promoId);
  if (error) return fail(dbError(error.message));
  refresh();
  return ok(null);
}

export async function deletePromotion(promoId: string): Promise<Result> {
  await requireStaff();
  if (!id.safeParse(promoId).success) return fail("Promoción no encontrada.");
  const supabase = await createClient();
  const { error } = await supabase.from("promotions").delete().eq("id", promoId);
  // Promotions already used by bookings keep the price; the FK sets promotion_id to null.
  if (error) return fail(dbError(error.message));
  refresh();
  return ok(null);
}

// ── Reservas fijas (RN-16) ──────────────────────────────────────────────────

const recurringSchema = z
  .object({
    customerId: id.optional(),
    guestName: z.string().trim().max(80).optional(),
    guestPhone: z.string().trim().optional(),
    weekday: z.number().int().min(0).max(6),
    startTime: time,
    endTime: time,
    validFrom: dateKey,
    validUntil: dateKey.optional(),
    notes: z.string().trim().max(200).optional(),
  })
  .refine((r) => r.customerId || (r.guestName && r.guestName.length >= 2), { message: "Elige un cliente o escribe un nombre." })
  .refine((r) => r.endTime > r.startTime, { message: "La hora de fin debe ser posterior a la de inicio." })
  .refine((r) => !r.guestPhone || isValidBolivianMobile(r.guestPhone), { message: "El celular debe tener 8 dígitos y empezar con 6 o 7." })
  .refine((r) => !r.validUntil || r.validUntil >= r.validFrom, { message: "La fecha final no puede ser anterior a la inicial." });

async function generate(): Promise<Result<number>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("generate_recurring_bookings");
  if (error) return fail(dbError(error.message));
  revalidatePath("/admin", "layout");
  revalidatePath("/reservar");
  return ok(data ?? 0);
}

/** Saves a weekly booking and generates the next 30 days; returns how many were created. */
export async function createRecurring(input: z.input<typeof recurringSchema>): Promise<Result<number>> {
  const session = await requireStaff();
  const parsed = recurringSchema.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const r = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("recurring_bookings").insert({
    customer_id: r.customerId ?? null,
    guest_name: r.customerId ? null : r.guestName,
    guest_phone: r.customerId || !r.guestPhone ? null : toStoredPhone(r.guestPhone),
    weekday: r.weekday,
    start_time: r.startTime,
    end_time: r.endTime,
    valid_from: r.validFrom,
    valid_until: r.validUntil || null,
    notes: r.notes || null,
    created_by: session.id,
  });
  if (error) return fail(dbError(error.message));
  return generate();
}

/** Pauses or resumes a weekly booking. Already generated bookings are kept. */
export async function setRecurringActive(recurringId: string, active: boolean): Promise<Result<number>> {
  await requireStaff();
  if (!id.safeParse(recurringId).success) return fail("Reserva fija no encontrada.");
  const supabase = await createClient();
  const { error } = await supabase.from("recurring_bookings").update({ is_active: active }).eq("id", recurringId);
  if (error) return fail(dbError(error.message));
  if (active) return generate();
  revalidatePath("/admin/configuracion");
  return ok(0);
}

export async function generateRecurringNow(): Promise<Result<number>> {
  await requireStaff();
  const result = await generate();
  revalidatePath("/admin/configuracion");
  return result;
}

// ── Cancha (datos, QR, fotos) ──────────────────────────────────────────────

const courtSchema = z.object({
  courtName: z.string().trim().min(2, "Escribe el nombre de la cancha.").max(60),
  address: z.string().trim().max(160),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  whatsappPhone: z.string().trim().refine((v) => !v || isValidBolivianMobile(v), "El WhatsApp debe tener 8 dígitos y empezar con 6 o 7."),
  rulesText: z.string().trim().max(3000),
  bankDetails: z.string().trim().max(500),
});

export async function saveCourtInfo(input: z.input<typeof courtSchema>): Promise<Result> {
  await requireStaff();
  const parsed = courtSchema.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const c = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase
    .from("settings")
    .update({
      court_name: c.courtName,
      address: c.address || null,
      latitude: c.latitude ?? null,
      longitude: c.longitude ?? null,
      whatsapp_phone: c.whatsappPhone ? toStoredPhone(c.whatsappPhone) : null,
      rules_text: c.rulesText || null,
      bank_details: c.bankDetails || null,
    })
    .eq("id", 1);
  if (error) return fail(dbError(error.message));
  refresh();
  revalidatePath("/reglas");
  return ok(null);
}

const assetPath = z.string().regex(/^[a-z0-9][a-z0-9/_.-]{2,120}$/i, "Archivo inválido.");

/** Points settings to a new payment QR already uploaded to public-assets. */
export async function setPaymentQr(path: string): Promise<Result> {
  await requireStaff();
  if (!assetPath.safeParse(path).success) return fail("Archivo inválido.");
  const supabase = await createClient();
  const { data: prev } = await supabase.from("settings").select("payment_qr_path").eq("id", 1).single();
  const { error } = await supabase.from("settings").update({ payment_qr_path: path }).eq("id", 1);
  if (error) return fail(dbError(error.message));
  if (prev?.payment_qr_path && prev.payment_qr_path !== path) {
    await supabase.storage.from("public-assets").remove([prev.payment_qr_path]);
  }
  refresh();
  return ok(null);
}

/** Saves the photo list (order matters: the first one is the cover). */
export async function setCourtPhotos(paths: string[], removed: string[] = []): Promise<Result> {
  await requireStaff();
  if (paths.length > 8 || ![...paths, ...removed].every((p) => assetPath.safeParse(p).success)) return fail("Archivo inválido.");
  const supabase = await createClient();
  const { error } = await supabase.from("settings").update({ photos: paths }).eq("id", 1);
  if (error) return fail(dbError(error.message));
  if (removed.length) await supabase.storage.from("public-assets").remove(removed);
  refresh();
  return ok(null);
}

// ── Parámetros ─────────────────────────────────────────────────────────────

const paramsSchema = z.object({
  depositPercent: z.coerce.number().min(0).max(100),
  minBookingMinutes: z.coerce.number().int().min(30).max(480).refine((v) => v % 30 === 0, "Usa múltiplos de 30 minutos."),
  maxAdvanceDays: z.coerce.number().int().min(1).max(365),
  pendingExpiryMinutes: z.coerce.number().int().min(1).max(1440),
  freeCancelHours: z.coerce.number().int().min(0).max(168),
  noShowBlockThreshold: z.coerce.number().int().min(1).max(20),
  reminderMinutesBefore: z.coerce.number().int().min(0, "Mínimo 0 minutos").max(4320, "Máximo 4320 minutos (3 días)"),
});

export async function saveParams(input: z.input<typeof paramsSchema>): Promise<Result> {
  await requireStaff();
  const parsed = paramsSchema.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const p = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase
    .from("settings")
    .update({
      deposit_percent: p.depositPercent,
      min_booking_minutes: p.minBookingMinutes,
      max_advance_days: p.maxAdvanceDays,
      pending_expiry_minutes: p.pendingExpiryMinutes,
      free_cancel_hours: p.freeCancelHours,
      no_show_block_threshold: p.noShowBlockThreshold,
      reminder_minutes_before: p.reminderMinutesBefore,
    })
    .eq("id", 1);
  if (error) return fail(dbError(error.message));
  refresh();
  revalidatePath("/reglas");
  return ok(null);
}
