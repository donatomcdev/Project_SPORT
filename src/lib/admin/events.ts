/** Human labels for booking_events (bitácora, RF-12). */
const EVENT_LABELS: Record<string, string> = {
  created: "Reserva creada",
  receipt_uploaded: "Comprobante subido · quedó Confirmada",
  receipt_approved: "Comprobante aprobado",
  receipt_rejected: "Comprobante rechazado",
  cancelled: "Reserva cancelada",
  expired: "Venció el plazo de pago",
  payment_registered: "Cobro registrado",
  no_show: "Marcada como No asistió",
  no_show_reverted: "Se quitó la marca No asistió",
  refunded: "Devolución registrada",
  reminder_sent: "Recordatorio enviado",
};

export function eventLabel(event: string, data: Record<string, unknown> | null, actor?: string | null): string {
  let label = EVENT_LABELS[event] ?? event;
  if (event === "created" && data?.source) {
    label += data.source === "manual" ? " por el personal" : data.source === "recurring" ? " (reserva fija)" : " por el cliente";
  }
  if (event === "cancelled" && data?.deposit_retained) label += " · adelanto retenido";
  if ((event === "receipt_rejected" || event === "cancelled") && typeof data?.note === "string" && data.note) {
    label += ` · ${data.note}`;
  }
  if (actor && event !== "created" && event !== "receipt_uploaded") label += ` por ${actor}`;
  return label;
}
