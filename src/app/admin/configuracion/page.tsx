import type { Metadata } from "next";

import { AdminPageHeader, RoleGuard } from "@/components/layout/admin-page";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Configuración" };

export default function SettingsPage() {
  return (
    <>
      <RoleGuard />
      <AdminPageHeader title="Configuración" />
      <ComingSoon title="Horarios, bloqueos, tarifas, reservas fijas y datos de la cancha" phase={5} />
    </>
  );
}
