import type { Metadata } from "next";
import { Suspense } from "react";

import { BackHeader } from "@/components/admin/back-header";
import { ManualBookingForm } from "@/components/admin/manual-booking-form";
import { parseDateKey } from "@/lib/admin/agenda";
import { requireStaff } from "@/lib/auth/session";
import { getCourtInfo } from "@/lib/data/court";

export const metadata: Metadata = { title: "Reserva manual" };

/** RF-11 · manual booking from the agenda (RN-17: confirmed right away). */
export default function NewManualBookingPage({ searchParams }: PageProps<"/admin/reservas/nueva">) {
  return (
    <Suspense fallback={<div className="m-4 h-96 animate-pulse rounded-2xl bg-white" />}>
      <NewManualBooking searchParams={searchParams} />
    </Suspense>
  );
}

async function NewManualBooking({ searchParams }: Pick<PageProps<"/admin/reservas/nueva">, "searchParams">) {
  await requireStaff();
  const [params, court] = await Promise.all([searchParams, getCourtInfo()]);
  const date = parseDateKey(params.d);
  const time = typeof params.t === "string" && /^\d{2}:\d{2}$/.test(params.t) ? params.t : undefined;

  return (
    <>
      <BackHeader href={`/admin?d=${date}`} title="Reserva manual" />
      <div className="px-4 pt-4 lg:max-w-xl lg:px-8">
        <ManualBookingForm
          initialDate={date}
          initialTime={time}
          openingHours={court.openingHours}
          slotMinutes={court.slotMinutes}
          minMinutes={court.minBookingMinutes}
        />
      </div>
    </>
  );
}
