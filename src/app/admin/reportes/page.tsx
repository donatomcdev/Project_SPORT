import type { Metadata } from "next";

import { AdminPageHeader, RoleGuard } from "@/components/layout/admin-page";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Reportes" };

export default function ReportsPage() {
  return (
    <>
      <RoleGuard />
      <AdminPageHeader title="Reportes" />
      <ComingSoon title="Ingresos, reservas y ocupación" phase={7} />
    </>
  );
}
