import { requireUser } from "@/lib/auth/session";
import { formatDuration } from "@/lib/booking/durations";
import { paymentLine } from "@/lib/booking/status";
import { renderTicket } from "@/lib/booking/ticket";
import { getMyBooking } from "@/lib/data/bookings";
import { getCourtInfo } from "@/lib/data/court";
import { formatLaPaz, formatTimeLaPaz } from "@/lib/dates";
import { formatBs } from "@/lib/money";
import { formatPhone } from "@/lib/phone";

/**
 * GET /mis-reservas/{id}/comprobante → PNG "boleta" of a confirmed booking.
 * RLS + getMyBooking make sure it is the signed-in customer's own booking.
 */
export async function GET(_req: Request, ctx: RouteContext<"/mis-reservas/[id]/comprobante">) {
  const { id } = await ctx.params;
  const session = await requireUser("/mis-reservas");
  const [booking, court] = await Promise.all([getMyBooking(session.id, id), getCourtInfo()]);
  if (!booking) return new Response("Reserva no encontrada", { status: 404 });
  if (booking.status !== "confirmed") {
    return new Response("El comprobante solo está disponible para reservas confirmadas", { status: 409 });
  }

  const pay = paymentLine(booking);
  const minutes = Math.round((Date.parse(booking.endsAt) - Date.parse(booking.startsAt)) / 60_000);
  const date = formatLaPaz(booking.startsAt, "EEEE d 'de' MMMM 'de' yyyy");

  const image = await renderTicket({
    code: booking.code,
    courtName: court.name,
    dateLine: date.charAt(0).toUpperCase() + date.slice(1),
    timeLine: `${formatTimeLaPaz(booking.startsAt)} – ${formatTimeLaPaz(booking.endsAt)} · ${formatDuration(minutes)}`,
    customerName: session.fullName || session.email || "Cliente",
    total: formatBs(booking.totalPrice),
    deposit: formatBs(pay.paid),
    balance: formatBs(pay.balance),
    whatsapp: court.whatsappPhone ? formatPhone(court.whatsappPhone) : null,
    address: court.address,
    issuedAt: formatLaPaz(new Date(), "dd/MM/yyyy HH:mm"),
  });
  image.headers.set("Content-Disposition", `inline; filename="vicos-sport-${booking.code}.png"`);
  return image;
}
