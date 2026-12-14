import { ArrowRight, Clock, Moon, ScrollText, Users } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { LocationCard } from "@/components/court/location-card";
import { PromoCard, TariffCards } from "@/components/court/tariff-cards";
import { PublicHeader } from "@/components/layout/public-header";
import { buttonVariants } from "@/components/ui/button";
import { weekdayOf } from "@/lib/booking/days";
import { rangesForWeekday } from "@/lib/court";
import { getCourtInfo } from "@/lib/data/court";
import { toDateKeyLaPaz } from "@/lib/dates";
import { formatDuration } from "@/lib/booking/durations";
import { cn } from "@/lib/utils";
import { InstallApp } from "@/components/pwa/install-app";

/** P1 · Inicio: hero, current tariffs, active promotions and how to get there. */
export default async function HomePage() {
  const court = await getCourtInfo();

  return (
    <div className="flex min-h-dvh flex-1 flex-col">
      <section className="relative overflow-hidden rounded-b-[28px] bg-pitch-900">
        {/* eslint-disable-next-line @next/next/no-img-element -- decorative SVG */}
        <img
          src="/brand/home-lines.svg"
          alt=""
          width={360}
          height={560}
          className="pointer-events-none absolute top-0 right-0 h-[560px] w-[360px]"
        />
        <div className="relative mx-auto flex max-w-md flex-col gap-6 px-4 pt-5 pb-7 lg:max-w-2xl">
          <PublicHeader />
          <div className="flex flex-col gap-4 pt-2">
            <Suspense fallback={<span className="h-8" />}>
              <OpenToday />
            </Suspense>
            <h1 className="font-display text-[44px] leading-[0.95] text-white">
              Reserva tu <span className="text-fire-yellow">cancha</span> en 1 minuto
            </h1>
            <p className="text-base leading-[1.5] text-green-100">
              Elige el día y la hora, paga el {court.depositPercent} % con QR y listo. Sin llamadas.
            </p>
          </div>
          <Link href="/reservar" className={cn(buttonVariants({ variant: "brand", size: "xl" }), "w-full")}>
            Reservar ahora
            <ArrowRight aria-hidden />
          </Link>
          <ul className="grid grid-cols-3 gap-2">
            <Feature icon={Users} title="5 vs 5" caption="Futsal" />
            <Feature icon={Moon} title="Nocturno" caption="con luces" />
            <Feature icon={Clock} title="Turnos" caption={`desde ${formatDuration(court.minBookingMinutes)}`} />
          </ul>
        </div>
      </section>

      <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-6 lg:max-w-2xl">
        <section className="flex flex-col gap-3" aria-labelledby="tariffs-heading">
          <h2 id="tariffs-heading" className="font-display text-2xl leading-[1.05] text-ink-900">
            Tarifas vigentes
          </h2>
          <TariffCards court={court} />
          {court.promotions.map((promo) => (
            <PromoCard key={promo.id} promo={promo} />
          ))}
          <Link
            href="/reglas"
            className={cn(buttonVariants({ size: "xl" }), "w-full rounded-xl bg-[#f79920] text-pitch-900 hover:bg-[#e8890f]")}
          >
            <ScrollText aria-hidden />
            Ver reglas
          </Link>
        </section>

        {court.photos.length > 0 && (
          <section className="flex flex-col gap-3" aria-labelledby="photos-heading">
            <h2 id="photos-heading" className="font-display text-2xl leading-[1.05] text-ink-900">
              La cancha
            </h2>
            <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
              {court.photos.map((url, i) => (
                <li key={url} className="aspect-[4/3] w-[78%] shrink-0 snap-start overflow-hidden rounded-2xl bg-ink-100 sm:w-[48%]">
                  {/* eslint-disable-next-line @next/next/no-img-element -- photos uploaded by staff */}
                  <img src={url} alt={`Foto ${i + 1} de ${court.name}`} loading="lazy" className="size-full object-cover" />
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="flex flex-col gap-3" aria-labelledby="location-heading">
          <h2 id="location-heading" className="font-display text-2xl leading-[1.05] text-ink-900">
            Cómo llegar
          </h2>
          <LocationCard court={court} />
        </section>

        <InstallApp />
      </div>

      <footer className="mt-auto px-4 py-8 text-center text-xs leading-[1.8] text-ink-500">
        <p>{court.name} · Reservas online</p>
        <p>Horarios en hora de La Paz</p>
      </footer>
    </div>
  );
}

/** "Abierto hoy · 08:00 – 12:30 · 19:00 – 23:00" (depends on today's date, so it is dynamic). */
async function OpenToday() {
  await connection();
  const court = await getCourtInfo();
  const ranges = rangesForWeekday(court.openingHours, weekdayOf(toDateKeyLaPaz()));
  const open = ranges.length > 0;

  return (
    <p className="flex w-fit items-center gap-2 rounded-full bg-pitch-800 px-3 py-1.5 text-xs font-semibold text-white">
      <span className={cn("size-2 rounded-full", open ? "bg-green-400" : "bg-ink-300")} aria-hidden />
      {open ? `Abierto hoy · ${ranges.join(" · ")}` : "Hoy cerrado"}
    </p>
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
