import type { Metadata } from "next";

import { AdminPageHeader, RoleGuard } from "@/components/layout/admin-page";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Empleados" };

export default function EmployeesPage() {
  return (
    <>
      <RoleGuard adminOnly />
      <AdminPageHeader title="Empleados" />
      <ComingSoon title="Asignar o quitar el rol de empleado" phase={4} />
    </>
  );
}
