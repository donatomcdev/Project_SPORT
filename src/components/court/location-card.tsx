import { MapPin, MessageCircle, Navigation } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { directionsLink, osmEmbedUrl, whatsappLink } from "@/lib/court";
import type { CourtInfo } from "@/lib/data/court";
import { cn } from "@/lib/utils";

/** Address, OpenStreetMap preview and the "Cómo llegar" / "WhatsApp" buttons. */
export function LocationCard({ court, showButtons = true }: { court: CourtInfo; showButtons?: boolean }) {
  const directions = directionsLink(court.latitude, court.longitude);
  const whatsapp = whatsappLink(court.whatsappPhone, `Hola, tengo una consulta sobre ${court.name}.`);
  const hasMap = court.latitude != null && court.longitude != null;

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-card">
      <div className="flex items-start gap-2.5">
        <MapPin className="mt-0.5 size-5 shrink-0 text-brand-red" aria-hidden />
        <div>
          <p className="text-sm leading-[1.35] font-semibold text-ink-900">
            {court.address ?? "Dirección por confirmar"}
          </p>
          <p className="text-xs leading-[1.4] text-ink-500">La Paz, Bolivia</p>
        </div>
      </div>
      {hasMap && (
        <div className="relative h-[180px] overflow-hidden rounded-xl bg-green-50">
          <iframe
            title={`Mapa de ${court.name}`}
            src={osmEmbedUrl(court.latitude!, court.longitude!)}
            className="pointer-events-none absolute inset-0 size-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer"
          />
          {directions && (
            <a
              href={directions}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute inset-0"
              aria-label="Abrir la ubicación en Google Maps"
            />
          )}
        </div>
      )}
      {showButtons && (directions || whatsapp) && (
        <div className="grid grid-cols-2 gap-2">
          {directions && (
            <a
              href={directions}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonVariants({ variant: "dark", size: "xl" }), "h-11 rounded-xl px-3 text-sm")}
            >
              <Navigation aria-hidden /> Cómo llegar
            </a>
          )}
          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonVariants({ variant: "outline", size: "xl" }), "h-11 rounded-xl px-3 text-sm")}
            >
              <MessageCircle aria-hidden /> WhatsApp
            </a>
          )}
        </div>
      )}
    </div>
  );
}
