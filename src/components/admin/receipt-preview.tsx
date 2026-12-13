"use client";

import { FileText, Search } from "lucide-react";
import { useState } from "react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

/** Receipt thumbnail that opens full size (signed URL, valid 10 min). */
export function ReceiptPreview({ url, isPdf }: { url: string | null; isPdf: boolean }) {
  const [open, setOpen] = useState(false);
  if (!url) {
    return <p className="rounded-xl bg-ink-100 px-4 py-6 text-center text-sm text-ink-500">No se pudo cargar el comprobante.</p>;
  }
  if (isPdf) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className="flex min-h-24 items-center justify-center gap-2 rounded-xl bg-ink-100 text-sm font-semibold text-ink-900">
        <FileText className="size-6 text-brand-red" aria-hidden /> Abrir comprobante (PDF)
      </a>
    );
  }
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="relative block h-48 w-full overflow-hidden rounded-xl bg-ink-100">
        {/* eslint-disable-next-line @next/next/no-img-element -- signed URL, short-lived */}
        <img src={url} alt="Comprobante del adelanto" className="size-full object-contain" />
        <span className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-full bg-pitch-900 px-2.5 py-1.5 text-xs font-semibold text-white">
          <Search className="size-3.5" aria-hidden /> Toca para ampliar
        </span>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92dvh] max-w-[calc(100%-1rem)] overflow-auto p-2 sm:max-w-2xl">
          <DialogTitle className="sr-only">Comprobante</DialogTitle>
          {/* eslint-disable-next-line @next/next/no-img-element -- signed URL, short-lived */}
          <img src={url} alt="Comprobante del adelanto" className="w-full rounded-lg" />
        </DialogContent>
      </Dialog>
    </>
  );
}
