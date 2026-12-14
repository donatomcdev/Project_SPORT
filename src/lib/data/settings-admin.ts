import "server-only";

import { createClient } from "@/lib/supabase/server";

/* Staff reads for /admin/configuracion (RLS: staff sees everything). */

export type AdminSettings = {
  courtName: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  whatsappPhone: string;
  rulesText: string;
  bankDetails: string;
  paymentQrPath: string | null;
  paymentQrUpdatedAt: string | null;
  photos: string[];
  dayRate: number;
  nightRate: number;
  nightStartsAt: string;
  depositPercent: number;
  minBookingMinutes: number;
  maxAdvanceDays: number;
  pendingExpiryMinutes: number;
  freeCancelHours: number;
  noShowBlockThreshold: number;
  reminderMinutesBefore: number;
};

export async function getAdminSettings(): Promise<AdminSettings> {
  const supabase = await createClient();
  const { data: s, error } = await supabase.from("settings").select("*").eq("id", 1).single();
  if (error) throw new Error(`No se pudo leer la configuración: ${error.message}`);
  return {
    courtName: s.court_name,
    address: s.address ?? "",
    latitude: s.latitude == null ? null : Number(s.latitude),
    longitude: s.longitude == null ? null : Number(s.longitude),
    whatsappPhone: s.whatsapp_phone ?? "",
    rulesText: s.rules_text ?? "",
    bankDetails: s.bank_details ?? "",
    paymentQrPath: s.payment_qr_path,
    paymentQrUpdatedAt: s.payment_qr_updated_at ?? null,
    photos: s.photos ?? [],
    dayRate: Number(s.day_rate_per_hour),
    nightRate: Number(s.night_rate_per_hour),
    nightStartsAt: s.night_starts_at.slice(0, 5),
    depositPercent: Number(s.deposit_percent),
    minBookingMinutes: s.min_booking_minutes,
    maxAdvanceDays: s.max_advance_days,
    pendingExpiryMinutes: s.pending_expiry_minutes,
    freeCancelHours: s.free_cancel_hours,
    noShowBlockThreshold: s.no_show_block_threshold,
    reminderMinutesBefore: s.reminder_minutes_before,
  };
}

export type BlockedPeriod = { id: string; startsAt: string; endsAt: string; reason: string | null };

/** Blocks that have not ended yet, soonest first. */
export async function getUpcomingBlocks(): Promise<BlockedPeriod[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("blocked_periods")
    .select("id, starts_at, ends_at, reason")
    .gt("ends_at", new Date().toISOString())
    .order("starts_at");
  return (data ?? []).map((b) => ({ id: b.id, startsAt: b.starts_at, endsAt: b.ends_at, reason: b.reason }));
}

export type AdminPromotion = {
  id: string;
  name: string;
  description: string | null;
  pricePerHour: number;
  validFrom: string;
  validUntil: string | null;
  weekdays: number[] | null;
  startTime: string | null;
  endTime: string | null;
  isActive: boolean;
};

export async function getAllPromotions(): Promise<AdminPromotion[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("promotions").select("*").order("is_active", { ascending: false }).order("created_at");
  return (data ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    pricePerHour: Number(p.price_per_hour),
    validFrom: p.valid_from,
    validUntil: p.valid_until,
    weekdays: p.weekdays,
    startTime: p.start_time?.slice(0, 5) ?? null,
    endTime: p.end_time?.slice(0, 5) ?? null,
    isActive: p.is_active,
  }));
}

export type RecurringItem = {
  id: string;
  name: string;
  customerId: string | null;
  weekday: number;
  startTime: string;
  endTime: string;
  validFrom: string;
  validUntil: string | null;
  isActive: boolean;
  notes: string | null;
};

export async function getRecurringBookings(): Promise<RecurringItem[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("recurring_bookings")
    .select("*, customer:profiles!recurring_bookings_customer_id_fkey(full_name)")
    .order("is_active", { ascending: false })
    .order("weekday")
    .order("start_time");
  return (data ?? []).map((r) => ({
    id: r.id,
    name: (r.customer as { full_name: string } | null)?.full_name || r.guest_name || "Sin nombre",
    customerId: r.customer_id,
    weekday: r.weekday,
    startTime: r.start_time.slice(0, 5),
    endTime: r.end_time.slice(0, 5),
    validFrom: r.valid_from,
    validUntil: r.valid_until,
    isActive: r.is_active,
    notes: r.notes,
  }));
}
