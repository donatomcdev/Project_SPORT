import type { Metadata } from "next";
import { Suspense } from "react";

import { ComingSoon } from "@/components/layout/coming-soon";
import { PageHeader } from "@/components/layout/page-header";
import { requireCompleteProfile } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Mis reservas" };

export default function MyBookingsPage() {
  return (
    <>
      <PageHeader title="Mis reservas" subtitle="Tus próximos turnos y tu historial." />
      <Suspense>
        <Guard />
      </Suspense>
      <ComingSoon title="Tus reservas" phase={3} />
    </>
  );
}

async function Guard() {
  await requireCompleteProfile("/mis-reservas");
  return null;
}
