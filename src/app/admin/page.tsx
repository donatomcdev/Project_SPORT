import type { Metadata } from "next";

import { AdminPageHeader, RoleGuard } from "@/components/layout/admin-page";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Agenda" };

export default function AdminAgendaPage() {
  return (
    <>
      <RoleGuard />
      <AdminPageHeader title="Agenda" />
      <ComingSoon title="Agenda diaria y semanal" phase={4} />
    </>
  );
}
