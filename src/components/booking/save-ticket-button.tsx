"use client";

import { Loader2, Share2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

/**
 * "Guardar comprobante": gets the booking's PNG ticket and opens the share
 * sheet on phones (WhatsApp, "Guardar imagen"…); on computers it downloads it.
 */
export function SaveTicketButton({ bookingId, code, className }: { bookingId: string; code: string; className?: string }) {
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      const res = await fetch(`/mis-reservas/${bookingId}/comprobante`, { cache: "no-store" });
      if (!res.ok) throw new Error(await res.text());
      const blob = await res.blob();
      const name = `vicos-sport-${code}.png`;
      const file = new File([blob], name, { type: "image/png" });
      const touch = window.matchMedia("(pointer: coarse)").matches;
      if (touch && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: "Comprobante de reserva", text: `Mi reserva en Vico's Sport · Código ${code}` });
        } catch (e) {
          if ((e as DOMException).name !== "AbortError") throw e; // closed the sheet: not an error
        }
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("Comprobante descargado.");
    } catch {
      toast.error("No pudimos generar el comprobante. Inténtalo de nuevo.");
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
      Guardar comprobante
    </button>
  );
}
