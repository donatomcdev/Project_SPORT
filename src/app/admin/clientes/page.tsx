import type { Metadata } from "next";

import { AdminPageHeader, RoleGuard } from "@/components/layout/admin-page";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Clientes" };

export default function CustomersPage() {
  return (
    <>
      <RoleGuard />
      <AdminPageHeader title="Clientes" />
      <ComingSoon title="Clientes, historial y bloqueos" phase={4} />
    </>
  );
}
