"use client";

import { MessageCircle } from "lucide-react";
import { useState } from "react";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TEMPLATE_LABELS, waLink, whatsappMessage, type WhatsAppTemplate } from "@/lib/whatsapp";

type Info = Parameters<typeof whatsappMessage>[1];

/** WhatsApp button: pick a ready-made message, then open wa.me (RF-12). */
export function WhatsAppMenu({ phone, info }: { phone: string; info: Info }) {
  const [open, setOpen] = useState(false);
  const templates = Object.keys(TEMPLATE_LABELS) as WhatsAppTemplate[];
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-13 items-center justify-center gap-2 rounded-lg bg-green-600 text-[15px] font-semibold text-white hover:bg-green-700"
      >
        <MessageCircle className="size-[18px]" aria-hidden /> WhatsApp
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] gap-3 rounded-2xl p-5 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl leading-[1.05]">Mensaje de WhatsApp</DialogTitle>
          </DialogHeader>
          <ul className="flex flex-col gap-2">
            {templates.map((t) => {
              const text = whatsappMessage(t, info);
              return (
                <li key={t}>
                  <a
                    href={waLink(phone, text) ?? "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setOpen(false)}
                    className="flex flex-col gap-1 rounded-xl border border-ink-200 px-3.5 py-3 hover:bg-green-50"
                  >
                    <span className="text-sm font-semibold text-ink-900">{TEMPLATE_LABELS[t]}</span>
                    <span className="line-clamp-2 text-xs text-ink-500">{text}</span>
                  </a>
                </li>
              );
            })}
            <li>
              <a
                href={waLink(phone) ?? "#"}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className="flex min-h-11 items-center justify-center text-sm font-semibold text-green-700"
              >
                Escribir sin plantilla
              </a>
            </li>
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
