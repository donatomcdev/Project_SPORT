import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AlertTriangle } from "lucide-react";

import { BookingPicker } from "@/components/booking/booking-picker";
import { DayStrip } from "@/components/booking/day-strip";
import { LiveRefresh } from "@/components/live/live-refresh";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { buttonVariants } from "@/components/ui/button";
import { requireCompleteProfile } from "@/lib/auth/session";
import { bookingDays, dayHeading, monthLabel } from "@/lib/booking/days";
import { getCourtInfo } from "@/lib/data/court";
import { getAvailability } from "@/lib/rpc/bookings";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { waLink } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Reservar" };

/** C1 · Reservar: day strip → slots → duration → summary → confirm. */
export default function ReservePage({ searchParams }: PageProps<"/reservar">) {
  return (
    <>
      <header className="flex items-center justify-between gap-3 px-4 pt-5 pb-4">
        <div className="flex flex-col gap-0.5">
          <h1 className="font-display text-[32px] leading-none text-ink-900">Reservar</h1>
          <p className="text-xs leading-[1.4] text-ink-500">Vico&apos;s Sport · Cancha de futsal</p>
        </div>
        <NotificationBell tone="light" className="lg:hidden" />
      </header>
      <Suspense fallback={<ReserveSkeleton />}>
        <ReserveContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ReserveContent({ searchParams }: Pick<PageProps<"/reservar">, "searchParams">) {
  const session = await requireCompleteProfile("/reservar");
  const [{ dia }, court] = await Promise.all([searchParams, getCourtInfo()]);

  // RN: a blocked customer can't book online (create_booking also rejects it).
  if (session.isBlocked) return <BlockedNotice whatsappPhone={court.whatsappPhone} />;

  const now = new Date();
  const openWeekdays = new Set(court.openingHours.map((h) => h.weekday));
  const days = bookingDays(court.maxAdvanceDays, openWeekdays, now);
  const requested = typeof dia === "string" ? dia : undefined;
  const selected =
    days.find((d) => d.key === requested) ?? days.find((d) => !d.isClosed) ?? days[0];

  const supabase = await createClient();
  const availability = await getAvailability(supabase, selected.key);

  return (
    <div className="flex flex-col gap-5">
      <LiveRefresh />
      <div className="-mt-1 rounded-b-[28px] bg-white pb-4 shadow-card">
        <DayStrip days={days} selectedKey={selected.key} monthLabel={monthLabel(selected.key)} />
      </div>
      {availability.error !== null ? (
        <p role="alert" className="mx-4 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {availability.error}
        </p>
      ) : (
        <BookingPicker
          key={selected.key}
          dayHeading={dayHeading(selected.key)}
          slots={availability.data}
          nowMs={now.getTime()}
          nightStartsAt={court.nightStartsAt}
          minBookingMinutes={court.minBookingMinutes}
          slotMinutes={court.slotMinutes}
          depositPercent={court.depositPercent}
          pendingExpiryMinutes={court.pendingExpiryMinutes}
        />
      )}
    </div>
  );
}

function BlockedNotice({ whatsappPhone }: { whatsappPhone: string | null }) {
  const wa = waLink(whatsappPhone, "Hola, mi cuenta está bloqueada y quiero desbloquearla para reservar.");
  return (
    <div className="mx-4 flex flex-col items-center gap-4 rounded-2xl bg-white px-5 py-8 text-center shadow-card">
      <span className="flex size-14 items-center justify-center rounded-full bg-red-50 text-state-noshow-ink">
        <AlertTriangle className="size-7" aria-hidden />
      </span>
      <div className="flex flex-col gap-1.5">
        <h2 className="text-lg font-semibold text-ink-900">Tu cuenta está bloqueada</h2>
        <p className="text-sm leading-[1.4] text-ink-500">
          Por inasistencias no puedes reservar online. Escríbenos por WhatsApp para desbloquearla.
        </p>
      </div>
      <div className="flex w-full flex-col gap-2">
        {wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "brand", size: "xl" }), "w-full")}>
            Escribir por WhatsApp
          </a>
        )}
        <Link href="/mis-reservas" className={cn(buttonVariants({ variant: "outline", size: "xl" }), "w-full")}>
          Ver mis reservas
        </Link>
      </div>
    </div>
  );
}

function ReserveSkeleton() {
  return (
    <div className="flex flex-col gap-5 px-4" aria-busy>
      <div className="h-[120px] animate-pulse rounded-2xl bg-white" />
      <div className="h-11 animate-pulse rounded-full bg-white" />
      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: 9 }, (_, i) => (
          <div key={i} className="h-[68px] animate-pulse rounded-xl bg-white" />
        ))}
      </div>
    </div>
  );
}
