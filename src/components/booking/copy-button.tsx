"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

/** Copies a value (e.g. the account number) to the clipboard. */
export function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          toast.success(`${label} copiado`);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          toast.error("No se pudo copiar. Mantén presionado el texto para copiarlo.");
        }
      }}
      className="-m-3 flex size-11 shrink-0 items-center justify-center rounded-full text-green-700 hover:bg-green-50"
      aria-label={`Copiar ${label.toLowerCase()}`}
    >
      {copied ? <Check className="size-[18px]" aria-hidden /> : <Copy className="size-[18px]" aria-hidden />}
    </button>
  );
}
