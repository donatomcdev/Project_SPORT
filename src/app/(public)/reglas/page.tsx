import { ArrowRight, ChevronLeft, ScrollText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { RulesList } from "@/components/court/rules-list";
import { buttonVariants } from "@/components/ui/button";
import { getCourtInfo } from "@/lib/data/court";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Reglas",
  description: "Reglas de uso, cancelación e inasistencias de la cancha.",
};

/** Court rules (editable from settings.rules_text) and booking policies. */
export default async function RulesPage() {
  const court = await getCourtInfo();

  return (
    <div className="flex min-h-dvh flex-1 flex-col pb-28">
      <header className="rounded-b-[28px] bg-pitch-900 px-4 pt-5 pb-6 text-white">
        <div className="mx-auto flex max-w-md flex-col gap-5 lg:max-w-2xl">
          <Link
            href="/"
            aria-label="Volver al inicio"
            className="flex size-11 items-center justify-center rounded-full bg-white text-ink-900"
          >
            <ChevronLeft className="size-[22px]" aria-hidden />
          </Link>
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-pitch-800 text-fire-yellow">
              <ScrollText className="size-5" aria-hidden />
            </span>
            <div>
              <h1 className="font-display text-[32px] leading-none">Reglas de la cancha</h1>
              <p className="text-xs leading-[1.4] text-green-100">{court.name} · Léelas antes de reservar</p>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-5 lg:max-w-2xl">
        <section className="rounded-2xl bg-white p-4 shadow-card">
          <RulesList court={court} />
        </section>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-ink-200 bg-white px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-md lg:max-w-2xl">
          <Link href="/reservar" className={cn(buttonVariants({ variant: "brand", size: "xl" }), "w-full rounded-xl")}>
            Reservar <ArrowRight aria-hidden />
          </Link>
        </div>
      </div>
    </div>
  );
}
