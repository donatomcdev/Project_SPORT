"use client";

import { ArrowRight, Check, FileText, Loader2, RefreshCw, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { confirmReceipt } from "@/lib/actions/bookings";
import { RECEIPT_ACCEPT, RECEIPT_TARGET_BYTES, receiptPath, validateReceipt } from "@/lib/booking/receipt";
import { compressImage } from "@/lib/image-compress";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

/**
 * C2 · ReceiptUpload (RF-08): pick a photo or PDF, compress photos to ≤ 1 MB,
 * upload to receipts/{uid}/… and call submit_receipt through a server action.
 */
export function ReceiptUpload({
  bookingId,
  userId,
  disabled,
  redirectTo = "/mis-reservas",
}: {
  bookingId: string;
  userId: string;
  disabled?: boolean;
  redirectTo?: string;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Free the preview's object URL when it changes or the component unmounts.
  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  function pick(selected: File | undefined) {
    if (!selected) return;
    const problem = validateReceipt(selected);
    setError(problem);
    setFile(problem ? null : selected);
    setPreview(!problem && selected.type.startsWith("image/") ? URL.createObjectURL(selected) : null);
  }

  async function send() {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const upload = await compressImage(file, RECEIPT_TARGET_BYTES);
      const path = receiptPath(userId, bookingId, upload.type);
      const supabase = createClient();
      const { error: storageError } = await supabase.storage
        .from("receipts")
        .upload(path, upload, { contentType: upload.type, upsert: false });
      if (storageError) {
        setError("No pudimos subir el archivo. Revisa tu conexión e inténtalo de nuevo.");
        return;
      }
      const result = await confirmReceipt(bookingId, path);
      if (result.error !== null) {
        setError(result.error);
        return;
      }
      toast.success("¡Listo! Tu reserva quedó confirmada.");
      router.push(redirectTo);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3.5">
      <input
        ref={inputRef}
        type="file"
        accept={RECEIPT_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => pick(e.target.files?.[0])}
        disabled={disabled || busy}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={disabled || busy}
        className={cn(
          "flex w-full flex-col items-center gap-2 rounded-xl border-[1.5px] border-dashed px-4 py-[22px] text-center transition-colors disabled:cursor-not-allowed disabled:opacity-50",
          file ? "border-green-700 bg-white" : "border-green-600 bg-green-50 hover:bg-green-100/60",
        )}
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- local blob preview
          <img src={preview} alt="Vista previa del comprobante" className="max-h-48 rounded-lg object-contain" />
        ) : (
          <span className="flex size-[46px] items-center justify-center rounded-full bg-green-100 text-green-700">
            {file ? <FileText className="size-[22px]" aria-hidden /> : <Upload className="size-[22px]" aria-hidden />}
          </span>
        )}
        <span className="text-sm leading-[1.35] font-semibold text-green-700">
          {file ? (
            <span className="flex items-center gap-1.5">
              <RefreshCw className="size-4" aria-hidden /> Cambiar archivo
            </span>
          ) : (
            "Toca para elegir una foto"
          )}
        </span>
        <span className="max-w-full truncate text-xs leading-[1.4] text-ink-500">
          {file ? file.name : "Foto o captura · JPG, PNG o PDF (máx. 5 MB)"}
        </span>
      </button>

      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <Button size="xl" className="w-full" disabled={!file || busy || disabled} onClick={send}>
        {busy ? <Loader2 className="animate-spin" aria-hidden /> : null}
        {busy ? "Enviando…" : "Enviar comprobante"}
        {!busy && <ArrowRight aria-hidden />}
      </Button>

      <p className="flex items-start gap-2 text-xs leading-[1.4] text-ink-500">
        <Check className="mt-px size-4 shrink-0 text-green-700" aria-hidden />
        Al enviarlo, tu reserva queda Confirmada. El personal lo revisa después.
      </p>
    </div>
  );
}
