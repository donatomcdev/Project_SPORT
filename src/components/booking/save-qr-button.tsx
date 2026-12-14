"use client";

import { Download, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { shareOrDownload } from "@/lib/share-file";

/**
 * Saves the payment QR to the phone's gallery (share sheet) or downloads it.
 * A plain <a download> does not work: the QR lives on another origin
 * (Supabase Storage), so the browser would just open it in a new tab.
 */
export function SaveQrButton({ url }: { url: string }) {
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      const ext = blob.type === "image/jpeg" ? "jpg" : blob.type === "image/webp" ? "webp" : "png";
      const result = await shareOrDownload(blob, `qr-pago-vicos-sport.${ext}`, { title: "QR de pago · Vico's Sport" });
      if (result === "downloaded") toast.success("QR descargado.");
    } catch {
      toast.error("No pudimos guardar el QR. Haz una captura de pantalla.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={save}
      disabled={busy}
      className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-pitch-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-pitch-800 disabled:opacity-70"
    >
      {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Download className="size-4" aria-hidden />}
      Guardar QR en la galería
    </button>
  );
}
