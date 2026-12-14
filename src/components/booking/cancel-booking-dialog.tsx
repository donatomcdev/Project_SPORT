"use client";

import { AlertTriangle, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cancelMyBooking } from "@/lib/actions/bookings";
import { formatBs } from "@/lib/money";

/**
 * Cancellation dialog (RN-12). The warning about losing the deposit is only
 * informative: cancel_booking decides in the database.
 */
export function CancelBookingDialog({
  bookingId,
  when,
  late,
  deposit,
  freeCancelHours,
  pending,
}: {
  bookingId: string;
  when: string;
  late: boolean;
  deposit: number;
  freeCancelHours: number;
  pending: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, startTransition] = useTransition();

  function confirm() {
    startTransition(async () => {
      const result = await cancelMyBooking(bookingId);
      if (result.error !== null) {
        toast.error(result.error);
        return;
      }
      toast.success(
        result.data.depositRetained
          ? "Reserva cancelada. El adelanto queda retenido."
          : "Reserva cancelada. El horario quedó libre.",
      );
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button
        variant="outline"
        className="h-11 rounded-full border-[1.5px] px-4 text-sm font-semibold"
        onClick={() => setOpen(true)}
      >
        Cancelar
      </Button>
      <DialogContent className="max-w-[calc(100%-2rem)] gap-4 rounded-2xl p-5">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl leading-[1.05]">¿Cancelar la reserva?</DialogTitle>
          <DialogDescription className="text-sm text-ink-700">{when}</DialogDescription>
        </DialogHeader>
        {late ? (
          <p className="flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2.5 text-sm leading-[1.45] text-state-noshow-ink">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            Faltan menos de {freeCancelHours} h para tu turno. Si cancelas ahora, se retiene el adelanto de{" "}
            {formatBs(deposit)}.
          </p>
        ) : (
          <p className="rounded-xl bg-green-50 px-3 py-2.5 text-sm leading-[1.45] text-green-800">
            {pending
              ? "Todavía no pagaste el adelanto, así que no pierdes nada. El horario quedará libre."
              : `Cancelas con ${freeCancelHours} h o más de anticipación: no hay penalidad y el adelanto se devuelve.`}
          </p>
        )}
        <DialogFooter className="flex-col gap-2 sm:flex-col">
          <Button variant="destructive" size="xl" className="w-full" disabled={busy} onClick={confirm}>
            {busy && <Loader2 className="animate-spin" aria-hidden />}
            Sí, cancelar reserva
          </Button>
          <DialogClose render={<Button variant="outline" size="xl" className="w-full" disabled={busy} />}>
            No, mantenerla
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
