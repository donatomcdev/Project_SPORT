import "server-only";

import type { AgendaBooking } from "@/lib/admin/agenda";
import type { BookingSummary } from "@/lib/booking/status";
import { createClient } from "@/lib/supabase/server";

/*
 * Staff reads. RLS lets staff read every booking, profile and event; each page
 * also calls requireStaff()/requireAdmin() before using these functions.
 */

const CUSTOMER = "customer:profiles!bookings_customer_id_fkey(id, full_name, phone, avatar_url, no_show_count, is_blocked)";

type CustomerEmbed = {
  id: string;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  no_show_count: number;
  is_blocked: boolean;
} | null;

function displayName(customer: CustomerEmbed, guestName: string | null): string {
  return customer?.full_name?.trim() || guestName?.trim() || "Sin nombre";
}

/** Bookings that start inside [from, to) (UTC instants), for the agenda. */
export async function getAgendaBookings(from: string, to: string): Promise<AgendaBooking[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookings")
    .select(`id, code, starts_at, ends_at, status, receipt_review, no_show, source, expires_at, guest_name, ${CUSTOMER}`)
    .gte("starts_at", from)
    .lt("starts_at", to)
    .order("starts_at");
  if (error) throw new Error(`No se pudo leer la agenda: ${error.message}`);
  return (data ?? []).map((b) => ({
    id: b.id,
    code: b.code,
    startsAt: new Date(b.starts_at).toISOString(),
    endsAt: new Date(b.ends_at).toISOString(),
    status: b.status,
    receiptReview: b.receipt_review,
    noShow: b.no_show,
    source: b.source,
    expiresAt: b.expires_at ? new Date(b.expires_at).toISOString() : null,
    name: displayName(b.customer as CustomerEmbed, b.guest_name),
  }));
}

/** Receipts waiting for review (menu badge, RF-13). */
export async function countPendingReceipts(): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("receipt_review", "pending_review");
  return count ?? 0;
}

export type BookingDetail = BookingSummary & {
  source: "online" | "manual" | "recurring";
  refundDue: number;
  refundedAmount: number;
  notes: string | null;
  cancelNote: string | null;
  reviewNote: string | null;
  guestName: string | null;
  guestPhone: string | null;
  customer: CustomerEmbed;
  name: string;
  phone: string | null;
  receiptUrl: string | null;
  receiptIsPdf: boolean;
  reviewedBy: string | null;
  events: { id: number; event: string; data: Record<string, unknown> | null; actor: string | null; createdAt: string }[];
};

/** Everything the booking detail page (A2) shows, with a 10-minute signed URL for the receipt. */
export async function getBookingDetail(id: string): Promise<BookingDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data: b } = await supabase
    .from("bookings")
    .select(
      `*, ${CUSTOMER}, reviewer:profiles!bookings_reviewed_by_fkey(full_name)`,
    )
    .eq("id", id)
    .maybeSingle();
  if (!b) return null;

  const [{ data: events }, signed] = await Promise.all([
    supabase
      .from("booking_events")
      .select("id, event, data, created_at, actor:profiles!booking_events_actor_id_fkey(full_name)")
      .eq("booking_id", id)
      .order("created_at"),
    b.receipt_path
      ? supabase.storage.from("receipts").createSignedUrl(b.receipt_path, 600)
      : Promise.resolve({ data: null }),
  ]);

  const customer = b.customer as CustomerEmbed;
  return {
    id: b.id,
    code: b.code,
    startsAt: new Date(b.starts_at).toISOString(),
    endsAt: new Date(b.ends_at).toISOString(),
    status: b.status,
    receiptReview: b.receipt_review,
    totalPrice: Number(b.total_price),
    depositAmount: Number(b.deposit_amount),
    amountPaid: Number(b.amount_paid),
    expiresAt: b.expires_at ? new Date(b.expires_at).toISOString() : null,
    cancelReason: b.cancel_reason,
    depositRetained: b.deposit_retained,
    noShow: b.no_show,
    source: b.source,
    refundDue: Number(b.refund_due),
    refundedAmount: Number(b.refunded_amount),
    notes: b.notes,
    cancelNote: b.cancel_note,
    reviewNote: b.review_note,
    guestName: b.guest_name,
    guestPhone: b.guest_phone,
    customer,
    name: displayName(customer, b.guest_name),
    phone: customer?.phone ?? b.guest_phone,
    receiptUrl: signed.data?.signedUrl ?? null,
    receiptIsPdf: /\.pdf$/i.test(b.receipt_path ?? ""),
    reviewedBy: (b.reviewer as { full_name: string } | null)?.full_name || null,
    events: (events ?? []).map((e) => ({
      id: e.id,
      event: e.event,
      data: (e.data as Record<string, unknown> | null) ?? null,
      actor: (e.actor as { full_name: string } | null)?.full_name || null,
      createdAt: e.created_at,
    })),
  };
}

export type ReceiptItem = {
  id: string;
  code: string;
  startsAt: string;
  endsAt: string;
  name: string;
  avatarUrl: string | null;
  depositAmount: number;
  uploadedAt: string | null;
  review: BookingSummary["receiptReview"];
  receiptUrl: string | null;
  receiptIsPdf: boolean;
};

/** A3 · receipts to review (or the last reviewed ones), with signed URLs. */
export async function getReceipts(reviewed: boolean): Promise<ReceiptItem[]> {
  const supabase = await createClient();
  let query = supabase
    .from("bookings")
    .select(`id, code, starts_at, ends_at, deposit_amount, receipt_path, receipt_uploaded_at, receipt_review, guest_name, ${CUSTOMER}`)
    .not("receipt_path", "is", null);
  query = reviewed
    ? query.in("receipt_review", ["approved", "rejected"]).order("reviewed_at", { ascending: false }).limit(30)
    : query.eq("receipt_review", "pending_review").order("receipt_uploaded_at");
  const { data, error } = await query;
  if (error) throw new Error(`No se pudieron leer los comprobantes: ${error.message}`);

  const paths = (data ?? []).map((r) => r.receipt_path!).filter(Boolean);
  const { data: signed } = paths.length
    ? await supabase.storage.from("receipts").createSignedUrls(paths, 600)
    : { data: [] as { path: string | null; signedUrl: string }[] };
  const urlByPath = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));

  return (data ?? []).map((r) => ({
    id: r.id,
    code: r.code,
    startsAt: new Date(r.starts_at).toISOString(),
    endsAt: new Date(r.ends_at).toISOString(),
    name: displayName(r.customer as CustomerEmbed, r.guest_name),
    avatarUrl: (r.customer as CustomerEmbed)?.avatar_url ?? null,
    depositAmount: Number(r.deposit_amount),
    uploadedAt: r.receipt_uploaded_at,
    review: r.receipt_review,
    receiptUrl: urlByPath.get(r.receipt_path) ?? null,
    receiptIsPdf: /\.pdf$/i.test(r.receipt_path ?? ""),
  }));
}

export type CustomerItem = {
  id: string;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  role: "admin" | "employee" | "customer";
  noShowCount: number;
  isBlocked: boolean;
  bookings: number;
};

/** A4 · customers (and, for A5, any profile) filtered by name or phone. */
export async function searchProfiles(opts: {
  query?: string;
  roles?: ("admin" | "employee" | "customer")[];
  filter?: "todos" | "faltas" | "bloqueados";
  limit?: number;
}): Promise<CustomerItem[]> {
  const supabase = await createClient();
  let q = supabase
    .from("profiles")
    .select("id, full_name, phone, avatar_url, role, no_show_count, is_blocked, bookings:bookings!bookings_customer_id_fkey(count)")
    .in("role", opts.roles ?? ["customer"])
    .order("is_blocked", { ascending: false })
    .order("full_name")
    .limit(opts.limit ?? 100);

  const term = opts.query?.trim().replace(/[%,()]/g, "");
  if (term) {
    const digits = term.replace(/\D/g, "");
    q = digits.length >= 3 ? q.or(`full_name.ilike.%${term}%,phone.ilike.%${digits}%`) : q.ilike("full_name", `%${term}%`);
  }
  if (opts.filter === "faltas") q = q.gt("no_show_count", 0);
  if (opts.filter === "bloqueados") q = q.eq("is_blocked", true);

  const { data, error } = await q;
  if (error) throw new Error(`No se pudieron leer los clientes: ${error.message}`);
  return (data ?? []).map((p) => ({
    id: p.id,
    fullName: p.full_name,
    phone: p.phone,
    avatarUrl: p.avatar_url,
    role: p.role,
    noShowCount: p.no_show_count,
    isBlocked: p.is_blocked,
    bookings: (p.bookings as unknown as { count: number }[])?.[0]?.count ?? 0,
  }));
}

/** Counts for the A4 header ("148 registrados · 2 bloqueados"). */
export async function countCustomers(): Promise<{ total: number; blocked: number }> {
  const supabase = await createClient();
  const [all, blocked] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "customer"),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "customer").eq("is_blocked", true),
  ]);
  return { total: all.count ?? 0, blocked: blocked.count ?? 0 };
}

/** A customer's latest bookings (history on the customer page). */
export async function getCustomerBookings(customerId: string): Promise<AgendaBooking[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("bookings")
    .select("id, code, starts_at, ends_at, status, receipt_review, no_show, source, expires_at, guest_name")
    .eq("customer_id", customerId)
    .order("starts_at", { ascending: false })
    .limit(30);
  return (data ?? []).map((b) => ({
    id: b.id,
    code: b.code,
    startsAt: new Date(b.starts_at).toISOString(),
    endsAt: new Date(b.ends_at).toISOString(),
    status: b.status,
    receiptReview: b.receipt_review,
    noShow: b.no_show,
    source: b.source,
    expiresAt: b.expires_at,
    name: "",
  }));
}

/** One customer's profile for the customer page. */
export async function getCustomer(id: string): Promise<CustomerItem | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, full_name, phone, avatar_url, role, no_show_count, is_blocked, bookings:bookings!bookings_customer_id_fkey(count)")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  return {
    id: data.id,
    fullName: data.full_name,
    phone: data.phone,
    avatarUrl: data.avatar_url,
    role: data.role,
    noShowCount: data.no_show_count,
    isBlocked: data.is_blocked,
    bookings: (data.bookings as unknown as { count: number }[])?.[0]?.count ?? 0,
  };
}
