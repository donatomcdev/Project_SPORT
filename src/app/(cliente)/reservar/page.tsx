import type { Metadata } from "next";
import { Suspense } from "react";

import { ComingSoon } from "@/components/layout/coming-soon";
import { PageHeader } from "@/components/layout/page-header";
import { requireCompleteProfile } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Reservar" };

export default function ReservePage() {
  return (
    <>
      <PageHeader title="Reservar" subtitle="Elige el día, el horario y la duración." />
      <Suspense>
        <Guard />
      </Suspense>
      <ComingSoon title="Disponibilidad y reserva" phase={2} />
    </>
  );
}

async function Guard() {
  await requireCompleteProfile("/reservar");
  return null;
}
