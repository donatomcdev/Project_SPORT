"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  cancelBookingAsStaff,
  markNoShowAction,
  markRefundedAction,
  registerPaymentAction,
} from "@/lib/actions/admin";
import { formatBs } from "@/lib/money";

import { ActionDialog } from "./action-dialog";

type Props = {
  bookingId: string;
  status: "pending" | "confirmed" | "cancelled";
  started: boolean;
  noShow: boolean;
  balance: number;
  amountPaid: number;
  refundDue: number;
};

/** A2 · staff actions (RF-12). The RPCs enforce every rule again. */
export function BookingActions({ bookingId, status, started, noShow, balance, amountPaid, refundDue }: Props) {
  const [amount, setAmount] = useState(String(balance));
  const [retain, setRetain] = useState(false);
  const [note, setNote] = useState("");
  const parsedAmount = Number(amount.replace(",", "."));

  return (
    <div className="flex flex-col gap-2.5">
      {status === "confirmed" && balance > 0 && (
        <ActionDialog
          trigger={(open) => (
            <Button variant="dark" size="xl" className="w-full" onClick={open}>
              Registrar cobro del saldo · {formatBs(balance)}
            </Button>
          )}
          title="Registrar cobro"
          description={`Saldo pendiente: ${formatBs(balance)}.`}
          confirmLabel="Registrar cobro"
          success="Cobro registrado."
          canConfirm={parsedAmount > 0 && parsedAmount <= balance}
          run={() => registerPaymentAction(bookingId, parsedAmount)}
        >
          <label className="flex flex-col gap-1.5 text-sm font-semibold text-ink-900">
            Monto cobrado (Bs)
            <Input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className="h-12 text-base" />
          </label>
        </ActionDialog>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        {status === "confirmed" && started && (
          <ActionDialog
            trigger={(open) => (
              <Button variant="outline" size="xl" className="w-full" onClick={open}>
                {noShow ? "Sí asistió" : "No asistió"}
              </Button>
            )}
            title={noShow ? "¿Quitar la inasistencia?" : "¿Marcar que no asistió?"}
            description={
              noShow
                ? "Se descuenta una falta del cliente."
                : "Se suma una falta al cliente. Al llegar al límite, su cuenta se bloquea sola (RN-14)."
            }
            confirmLabel={noShow ? "Quitar marca" : "Marcar No asistió"}
            success={noShow ? "Se quitó la marca No asistió." : "Marcada como No asistió."}
            destructive={!noShow}
            run={() => markNoShowAction(bookingId, !noShow)}
          />
        )}
        {refundDue > 0 && (
          <ActionDialog
            trigger={(open) => (
              <Button variant="outline" size="xl" className="w-full" onClick={open}>
                Devolución
              </Button>
            )}
            title="¿Registrar la devolución?"
            description={`Confirma que devolviste ${formatBs(refundDue)} al cliente.`}
            confirmLabel="Sí, ya se devolvió"
            success="Devolución registrada."
            run={() => markRefundedAction(bookingId)}
          />
        )}
      </div>

      {status !== "cancelled" && (
        <ActionDialog
          trigger={(open) => (
            <Button variant="outline" size="xl" className="w-full text-brand-red hover:bg-red-50" onClick={open}>
              Cancelar reserva
            </Button>
          )}
          title="¿Cancelar la reserva?"
          description="El horario queda libre y el cliente recibe un aviso."
          confirmLabel="Sí, cancelar"
          success="Reserva cancelada."
          destructive
          run={() => cancelBookingAsStaff(bookingId, retain, note)}
        >
          {amountPaid > 0 && (
            <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl bg-ink-100 px-3.5 py-2">
              <input type="checkbox" checked={retain} onChange={(e) => setRetain(e.target.checked)} className="size-5 accent-brand-red" />
              <span className="text-sm text-ink-900">
                Retener el adelanto (no se devuelve). Si no lo marcas, queda una devolución pendiente.
              </span>
            </label>
          )}
          <label className="flex flex-col gap-1.5 text-sm font-semibold text-ink-900">
            Motivo (opcional)
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={200}
              rows={2}
              className="rounded-xl border border-ink-200 px-3 py-2.5 text-base font-normal outline-none focus-visible:border-green-700"
            />
          </label>
        </ActionDialog>
      )}
    </div>
  );
}
