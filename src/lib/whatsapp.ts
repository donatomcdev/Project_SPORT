import { formatLaPaz, formatTimeLaPaz } from "@/lib/dates";
import { formatBs } from "@/lib/money";

/** wa.me link to a stored phone ("59171234567") with a prefilled message. */
export function waLink(phone: string | null | undefined, text?: string): string | null {
  const digits = phone?.replace(/\D/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export type WhatsAppTemplate = "reminder" | "confirmed" | "cancelled" | "balance";

type BookingInfo = {
  name: string;
  courtName: string;
  startsAt: string;
  endsAt: string;
  code: string;
  balance?: number;
  reason?: string | null;
};

export const TEMPLATE_LABELS: Record<WhatsAppTemplate, string> = {
  reminder: "Recordatorio",
  confirmed: "Confirmación",
  balance: "Saldo pendiente",
  cancelled: "Cancelación",
};

/** Ready-made messages for the booking detail (RF-12). */
export function whatsappMessage(template: WhatsAppTemplate, b: BookingInfo): string {
  const first = b.name.trim().split(/\s+/)[0] || "Hola";
  const when = `${formatLaPaz(b.startsAt, "EEEE d 'de' MMMM")} de ${formatTimeLaPaz(b.startsAt)} a ${formatTimeLaPaz(b.endsAt)}`;
  switch (template) {
    case "reminder":
      return `Hola ${first}, te recordamos tu reserva en ${b.courtName} el ${when} (código ${b.code}). ¡Te esperamos!`;
    case "confirmed":
      return `Hola ${first}, tu reserva en ${b.courtName} para el ${when} está confirmada (código ${b.code}).`;
    case "balance":
      return `Hola ${first}, para tu reserva del ${when} queda un saldo de ${formatBs(b.balance ?? 0)} que se paga en la cancha.`;
    case "cancelled":
      return `Hola ${first}, tu reserva en ${b.courtName} del ${when} (código ${b.code}) fue cancelada.${b.reason ? ` Motivo: ${b.reason}.` : ""}`;
  }
}
