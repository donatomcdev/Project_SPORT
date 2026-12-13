import { ArrowRight, Check, ChevronLeft, Clock, Flame, ImageIcon, MessageCircle, Moon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { LocationCard } from "@/components/court/location-card";
import { dayTariffRange, promotionWhen } from "@/components/court/tariff-cards";
import { buttonVariants } from "@/components/ui/button";
import { parseRules, weeklySchedule, whatsappLink } from "@/lib/court";
import { getCourtInfo } from "@/lib/data/court";
import { formatBsShort } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "La cancha",
  description: "Ubicación, horarios, tarifas y reglas de la cancha de futsal.",
};

/** P2 · Cancha: photos, location, opening hours, tariffs and rules (all from the database). */
export default async function CourtPage() {
  const court = await getCourtInfo();
  const schedule = weeklySchedule(court.openingHours);
  const rules = parseRules(court.rulesText);
  const whatsapp = whatsappLink(court.whatsappPhone, `Hola, tengo una consulta sobre ${court.name}.`);
  const [cover, ...thumbs] = court.photos;

  return (
    <div className="flex min-h-dvh flex-1 flex-col pb-28">
      {/* Gallery */}
      <div className="relative">
        <div className="relative h-[240px] overflow-hidden bg-linear-150 from-[#218c45] to-[#0d4021] to-70% lg:h-[320px]">
          {cover ? (
            <Image src={cover} alt={`Foto de ${court.name}`} fill priority sizes="100vw" className="object-cover" />
          ) : (
            <FieldLines />
          )}
        </div>
        <div className="absolute inset-x-0 top-3.5 mx-auto flex max-w-2xl items-center justify-between px-4">
          <Link
            href="/"
            aria-label="Volver al inicio"
            className="flex size-11 items-center justify-center rounded-full bg-white text-ink-900 shadow-card"
          >
            <ChevronLeft className="size-[22px]" aria-hidden />
          </Link>
          {court.photos.length > 0 && (
            <span className="flex items-center gap-1.5 rounded-full bg-black/50 px-3 py-1.5 text-sm font-semibold text-white">
              <ImageIcon className="size-4" aria-hidden />
              {court.photos.length} {court.photos.length === 1 ? "foto" : "fotos"}
            </span>
          )}
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-5 lg:max-w-2xl">
        <div className="flex items-center gap-3">
          <Logo width={42} />
          <div>
            <h1 className="font-display text-[32px] leading-none text-ink-900">{court.name}</h1>
            <p className="text-sm leading-[1.45] text-ink-500">Cancha de futsal · 5 vs 5</p>
          </div>
        </div>

        {thumbs.length > 0 && (
          <ul className="grid grid-cols-3 gap-2">
            {thumbs.slice(0, 3).map((src, i) => (
              <li key={src} className="relative h-[72px] overflow-hidden rounded-xl bg-pitch-800">
                <Image src={src} alt="" fill sizes="33vw" className="object-cover" />
                {i === 2 && thumbs.length > 3 && (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm font-semibold text-white">
                    +{thumbs.length - 3} fotos
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}

        <LocationCard court={court} showButtons={false} />

        <Card title="Horario de atención">
          <dl className="flex flex-col gap-3">
            {schedule.map((row) => (
              <div key={row.label} className="flex items-start justify-between gap-4 text-sm">
                <dt className="leading-[1.45] text-ink-700">{row.label}</dt>
                <dd className={cn("text-right leading-[1.35] font-semibold", row.ranges.length ? "text-ink-900" : "text-ink-500")}>
                  {row.ranges.length ? row.ranges.map((r) => <span key={r} className="block">{r}</span>) : "Cerrado"}
                </dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card title="Tarifas">
          <ul className="flex flex-col gap-3">
            <TariffRow icon={<Clock className="size-[18px] text-green-700" aria-hidden />} iconClass="bg-green-50"
              name="Diurna" detail={dayTariffRange(court)} price={court.dayRate} priceClass="text-green-700" />
            <TariffRow icon={<Moon className="size-[18px] text-fire-yellow" aria-hidden />} iconClass="bg-pitch-900"
              name="Nocturna" detail={`Desde las ${court.nightStartsAt}`} price={court.nightRate} priceClass="text-pitch-900" />
            {court.promotions.map((promo) => (
              <TariffRow key={promo.id} icon={<Flame className="size-[18px] text-brand-red" aria-hidden />} iconClass="bg-fire-soft"
                name={promo.name} detail={promotionWhen(promo)} price={promo.pricePerHour} priceClass="text-brand-red" />
            ))}
          </ul>
          <p className="text-xs leading-[1.4] text-ink-500">
            Se cobra por bloques de 30 min. Al reservar pagas un adelanto del {court.depositPercent} % y el saldo en la cancha.
          </p>
        </Card>

        <Card title="Reglas de la cancha" id="reglas">
          <ul className="flex flex-col gap-3">
            {rules.map((rule) => <RuleItem key={rule}>{rule}</RuleItem>)}
            <RuleItem id="cancelacion">
              Cancela gratis hasta {court.freeCancelHours} h antes; después se retiene el adelanto.
            </RuleItem>
            <RuleItem>Con {court.noShowBlockThreshold} inasistencias, la cuenta se bloquea.</RuleItem>
          </ul>
        </Card>
      </div>

      {/* Fixed actions */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-ink-200 bg-white px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-md gap-2.5 lg:max-w-2xl">
          {whatsapp && (
            <a href={whatsapp} target="_blank" rel="noopener noreferrer"
              className={cn(buttonVariants({ variant: "outline", size: "xl" }), "flex-1 rounded-xl")}>
              <MessageCircle aria-hidden /> WhatsApp
            </a>
          )}
          <Link href="/reservar" className={cn(buttonVariants({ variant: "brand", size: "xl" }), "flex-1 rounded-xl")}>
            Reservar <ArrowRight aria-hidden />
          </Link>
        </div>
      </div>
    </div>
  );
}

function Card({ title, id, children }: { title: string; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="flex scroll-mt-4 flex-col gap-3 rounded-2xl bg-white p-4 shadow-card">
      <h2 className="font-display text-2xl leading-[1.05] text-ink-900">{title}</h2>
      {children}
    </section>
  );
}

function TariffRow({ icon, iconClass, name, detail, price, priceClass }: {
  icon: React.ReactNode; iconClass: string; name: string; detail: string; price: number; priceClass: string;
}) {
  return (
    <li className="flex items-center gap-2.5">
      <span className={cn("flex size-[34px] shrink-0 items-center justify-center rounded-xl", iconClass)}>{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-[1.35] font-semibold text-ink-900">{name}</p>
        <p className="text-xs leading-[1.4] text-ink-500">{detail}</p>
      </div>
      <p className={cn("shrink-0 text-base font-semibold", priceClass)}>{formatBsShort(price)} / h</p>
    </li>
  );
}

function RuleItem({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <li id={id} className="flex scroll-mt-4 items-start gap-2.5 text-sm leading-[1.45] text-ink-700">
      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-green-100">
        <Check className="size-3.5 text-green-700" aria-hidden />
      </span>
      {children}
    </li>
  );
}

/** Decorative pitch lines shown while there are no photos. */
function FieldLines() {
  return (
    <svg aria-hidden viewBox="0 0 360 240" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
      <circle cx="180" cy="120" r="54" fill="none" stroke="white" strokeOpacity="0.35" strokeWidth="2" />
      <circle cx="180" cy="120" r="4" fill="white" fillOpacity="0.35" />
      <rect x="179" y="0" width="2" height="240" fill="white" fillOpacity="0.35" />
    </svg>
  );
}
