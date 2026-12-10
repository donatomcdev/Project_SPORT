import type { Metadata } from "next";

import { AdminPageHeader, RoleGuard } from "@/components/layout/admin-page";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Comprobantes" };

export default function ReceiptsPage() {
  return (
    <>
      <RoleGuard />
      <AdminPageHeader title="Comprobantes" />
      <ComingSoon title="Bandeja de comprobantes por revisar" phase={4} />
    </>
  );
}
