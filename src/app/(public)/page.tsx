import { ArrowRight, Clock, Moon, Users } from "lucide-react";
import Link from "next/link";

import { PublicHeader } from "@/components/layout/public-header";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * P1 · Inicio. Phase 1 ships the hero and navigation; tariffs, promotions
 * and the location card read the database and arrive in Phase 2.
 */
export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-1 flex-col">
      <section className="relative overflow-hidden rounded-b-[28px] bg-pitch-900">
        {/* eslint-disable-next-line @next/next/no-img-element -- decorative SVG */}
        <img
          src="/brand/auth-lines.svg"
          alt=""
          width={360}
          height={260}
          className="pointer-events-none absolute top-24 -right-10 h-[260px] w-[360px] opacity-80"
        />
        <div className="relative mx-auto flex max-w-md flex-col gap-6 px-4 pt-5 pb-7 lg:max-w-2xl">
          <PublicHeader />
          <div className="flex flex-col gap-4 pt-4">
            <h1 className="font-display text-[44px] leading-[0.95] text-white">
              Reserva tu <span className="text-fire-yellow">cancha</span> en 1 minuto
            </h1>
            <p className="text-base leading-[1.5] text-green-100">
              Elige el día y la hora, paga el 20 % con QR y listo. Sin llamadas.
            </p>
          </div>
          <Link href="/reservar" className={cn(buttonVariants({ variant: "brand", size: "xl" }), "w-full")}>
            Reservar ahora
            <ArrowRight aria-hidden />
          </Link>
          <ul className="grid grid-cols-3 gap-2">
            <Feature icon={Users} title="5 vs 5" caption="Futsal" />
            <Feature icon={Moon} title="Nocturno" caption="con luces" />
            <Feature icon={Clock} title="Turnos" caption="desde 1 h" />
          </ul>
        </div>
      </section>

      <footer className="mt-auto px-4 py-8 text-center text-xs leading-[1.8] text-ink-500">
        <p>Vico&apos;s Sport · Reservas online</p>
        <p>Horarios en hora de La Paz</p>
      </footer>
    </div>
  );
}

function Feature({ icon: Icon, title, caption }: { icon: typeof Users; title: string; caption: string }) {
  return (
    <li className="flex flex-col gap-1.5 rounded-xl bg-pitch-800 p-3">
      <Icon className="size-5 text-fire-yellow" aria-hidden />
      <span className="text-sm leading-[1.35] font-semibold text-white">{title}</span>
      <span className="text-xs leading-[1.4] text-green-100">{caption}</span>
    </li>
  );
}
