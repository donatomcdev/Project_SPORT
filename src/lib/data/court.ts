import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import type { OpeningRange } from "@/lib/court";
import { toDateKeyLaPaz } from "@/lib/dates";
import { createPublicClient } from "@/lib/supabase/public";

export type Promotion = {
  id: string;
  name: string;
  description: string | null;
  pricePerHour: number;
  weekdays: number[] | null;
  startTime: string | null;
  endTime: string | null;
};

export type CourtInfo = {
  name: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  whatsappPhone: string | null;
  rulesText: string | null;
  photos: string[];
  /** Public URL of the payment QR image, or null until staff uploads one. */
  paymentQrUrl: string | null;
  paymentQrPath: string | null;
  paymentQrUpdatedAt: string | null;
  /** Free text, one "Label: value" per line (e.g. "Banco: BCP"). */
  bankDetails: string | null;
  dayRate: number;
  nightRate: number;
  nightStartsAt: string;
  depositPercent: number;
  freeCancelHours: number;
  noShowBlockThreshold: number;
  maxAdvanceDays: number;
  minBookingMinutes: number;
  slotMinutes: number;
  pendingExpiryMinutes: number;
  openingHours: OpeningRange[];
  promotions: Promotion[];
};

/** Cache tag to revalidate when staff edits settings, hours or promotions (Phase 5). */
export const COURT_CACHE_TAG = "court";

/**
 * Public court data (settings, opening hours and current promotions).
 * Cached for everyone; revalidate with updateTag(COURT_CACHE_TAG).
 */
export async function getCourtInfo(): Promise<CourtInfo> {
  "use cache";
  cacheTag(COURT_CACHE_TAG);
  cacheLife("minutes"); // short: payment QR and bank details must update quickly

  const supabase = createPublicClient();
  const today = toDateKeyLaPaz();

  const [settingsRes, hoursRes, promosRes] = await Promise.all([
    supabase.from("settings").select("*").eq("id", 1).single(),
    supabase.from("opening_hours").select("weekday, open_time, close_time").order("weekday").order("open_time"),
    supabase
      .from("promotions")
      .select("id, name, description, price_per_hour, weekdays, start_time, end_time, valid_from, valid_until")
      .eq("is_active", true)
      .lte("valid_from", today)
      .or(`valid_until.is.null,valid_until.gte.${today}`)
      .order("price_per_hour"),
  ]);

  if (settingsRes.error) throw new Error(`No se pudo leer la configuración: ${settingsRes.error.message}`);
  const s = settingsRes.data;

  return {
    name: s.court_name,
    address: s.address,
    latitude: s.latitude == null ? null : Number(s.latitude),
    longitude: s.longitude == null ? null : Number(s.longitude),
    whatsappPhone: s.whatsapp_phone,
    rulesText: s.rules_text,
    photos: (s.photos ?? []).map(publicAssetUrl),
    paymentQrUrl: s.payment_qr_path ? publicAssetUrl(s.payment_qr_path) : null,
    paymentQrPath: s.payment_qr_path,
    paymentQrUpdatedAt: s.payment_qr_updated_at ?? null,
    bankDetails: s.bank_details,
    dayRate: Number(s.day_rate_per_hour),
    nightRate: Number(s.night_rate_per_hour),
    nightStartsAt: s.night_starts_at.slice(0, 5),
    depositPercent: Number(s.deposit_percent),
    freeCancelHours: s.free_cancel_hours,
    noShowBlockThreshold: s.no_show_block_threshold,
    maxAdvanceDays: s.max_advance_days,
    minBookingMinutes: s.min_booking_minutes,
    slotMinutes: s.slot_minutes,
    pendingExpiryMinutes: s.pending_expiry_minutes,
    openingHours: (hoursRes.data ?? []).map((h) => ({
      weekday: h.weekday,
      openTime: h.open_time,
      closeTime: h.close_time,
    })),
    promotions: (promosRes.data ?? []).map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      pricePerHour: Number(p.price_per_hour),
      weekdays: p.weekdays,
      startTime: p.start_time,
      endTime: p.end_time,
    })),
  };
}

/** Public URL of a file in the 'public-assets' bucket (court photos, payment QR). */
export function publicAssetUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/public-assets/${path}`;
}
