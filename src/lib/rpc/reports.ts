import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { OccupancyRow } from "@/lib/reports/occupancy";
import type { ReportGroup, ReportRange } from "@/lib/reports/range";
import type { Database } from "@/types/database";

import type { RpcResult } from "./bookings";

type Client = SupabaseClient<Database>;

const GENERIC_ERROR = "No pudimos cargar el reporte. Inténtalo de nuevo.";
const fail = (error: { message?: string }) => ({ data: null, error: error.message?.trim() || GENERIC_ERROR });

export type IncomeRow = {
  periodStart: string; // "yyyy-MM-dd" (La Paz)
  paidBookings: number;
  collected: number;
  retainedDeposits: number;
  refunds: number;
  net: number;
};

export type BookingsSummary = {
  total: number;
  confirmed: number;
  pending: number;
  cancelled: number;
  cancelledByCustomer: number;
  cancelledByStaff: number;
  expired: number;
  invalidReceipt: number;
  lateCancellations: number;
  noShows: number;
  bookedHours: number;
};

/** RPC report_income (admin only): money per day, week or month. */
export async function getIncomeReport(
  supabase: Client,
  range: ReportRange,
  group: ReportGroup,
): Promise<RpcResult<IncomeRow[]>> {
  const { data, error } = await supabase.rpc("report_income", { p_from: range.from, p_to: range.to, p_group: group });
  if (error) return fail(error);
  return {
    data: (data ?? []).map((r) => ({
      periodStart: String(r.period_start).slice(0, 10),
      paidBookings: Number(r.paid_bookings),
      collected: Number(r.collected),
      retainedDeposits: Number(r.retained_deposits),
      refunds: Number(r.refunds),
      net: Number(r.net_income),
    })),
    error: null,
  };
}

/** RPC report_bookings_summary (staff): totals and cancellation reasons. */
export async function getBookingsSummary(supabase: Client, range: ReportRange): Promise<RpcResult<BookingsSummary>> {
  const { data, error } = await supabase.rpc("report_bookings_summary", { p_from: range.from, p_to: range.to });
  if (error) return fail(error);
  const r = data?.[0];
  return {
    data: {
      total: Number(r?.total ?? 0),
      confirmed: Number(r?.confirmed ?? 0),
      pending: Number(r?.pending ?? 0),
      cancelled: Number(r?.cancelled ?? 0),
      cancelledByCustomer: Number(r?.cancelled_by_customer ?? 0),
      cancelledByStaff: Number(r?.cancelled_by_staff ?? 0),
      expired: Number(r?.expired ?? 0),
      invalidReceipt: Number(r?.invalid_receipt ?? 0),
      lateCancellations: Number(r?.late_cancellations ?? 0),
      noShows: Number(r?.no_shows ?? 0),
      bookedHours: Number(r?.booked_hours ?? 0),
    },
    error: null,
  };
}

/** RPC report_occupancy (staff): booked vs open 30-min slots per weekday and time. */
export async function getOccupancyReport(supabase: Client, range: ReportRange): Promise<RpcResult<OccupancyRow[]>> {
  const { data, error } = await supabase.rpc("report_occupancy", { p_from: range.from, p_to: range.to });
  if (error) return fail(error);
  return {
    data: (data ?? []).map((r) => ({
      weekday: Number(r.weekday),
      slotTime: String(r.slot_time),
      totalSlots: Number(r.total_slots),
      bookedSlots: Number(r.booked_slots),
    })),
    error: null,
  };
}
