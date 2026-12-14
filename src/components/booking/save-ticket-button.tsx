"use client";

import { Loader2, Share2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { shareOrDownload } from "@/lib/share-file";
import { cn } from "@/lib/utils";

/**
 * "Guardar ticket": gets the booking's PNG ticket and opens the share sheet on
 * phones (WhatsApp, "Guardar imagen"…); on computers it downloads it.
 */
export function SaveTicketButton({ bookingId, code, className }: { bookingId: string; code: string; className?: string }) {
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      const res = await fetch(`/mis-reservas/${bookingId}/ticket`, { cache: "no-store" });
      if (!res.ok) throw new Error(await res.text());
      const result = await shareOrDownload(await res.blob(), `vicos-sport-${code}.png`, {
        title: "Ticket de reserva",
        text: `Mi reserva en Vico's Sport · Código ${code}`,
      });
      if (result === "downloaded") toast.success("Ticket descargado.");
    } catch {
      toast.error("No pudimos generar el ticket. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={save}
      disabled={busy}
      className={cn(
        "flex h-11 w-full items-center justify-center gap-2 rounded-full bg-pitch-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-pitch-800 disabled:opacity-70",
        className,
      )}
    >
      {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Share2 className="size-4" aria-hidden />}
      Guardar ticket
    </button>
  );
}
