"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { reviewReceiptAction } from "@/lib/actions/admin";
import { formatBs } from "@/lib/money";

import { ActionDialog } from "./action-dialog";

/** Aprobar / Rechazar (con motivo) for one receipt (RF-13, RN-15). */
export function ReceiptReviewButtons({ bookingId, deposit }: { bookingId: string; deposit: number }) {
  const [note, setNote] = useState("");
  return (
    <div className="grid grid-cols-2 gap-2.5">
      <ActionDialog
        trigger={(open) => (
          <Button variant="outline" size="xl" className="w-full border-red-200 text-brand-red hover:bg-red-50" onClick={open}>
            Rechazar
          </Button>
        )}
        title="¿Rechazar el comprobante?"
        description="La reserva se anula y el horario queda libre. El cliente verá el motivo."
        confirmLabel="Rechazar y anular"
        success="Comprobante rechazado. La reserva quedó anulada."
        destructive
        canConfirm={note.trim().length >= 3}
        run={() => reviewReceiptAction(bookingId, false, note)}
      >
        <label className="flex flex-col gap-1.5 text-sm font-semibold text-ink-900">
          Motivo
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={200}
            rows={2}
            placeholder="Ej.: el monto no coincide"
            className="rounded-xl border border-ink-200 px-3 py-2.5 text-base font-normal outline-none focus-visible:border-green-700"
          />
        </label>
      </ActionDialog>
      <ActionDialog
        trigger={(open) => (
          <Button size="xl" className="w-full bg-green-600 text-white hover:bg-green-700" onClick={open}>
            Aprobar
          </Button>
        )}
        title="¿Aprobar el comprobante?"
        description={`Se registra el adelanto de ${formatBs(deposit)} como cobrado.`}
        confirmLabel="Sí, aprobar"
        success="Comprobante aprobado."
        run={() => reviewReceiptAction(bookingId, true)}
      />
    </div>
  );
}
