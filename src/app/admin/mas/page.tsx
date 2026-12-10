import { LogOut, User } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminMoreLinks } from "@/components/layout/admin-nav";
import { AdminPageHeader } from "@/components/layout/admin-page";
import { ProfileCard, ProfileRow, ProfileRowButton } from "@/components/profile/profile-row";
import { signOut } from "@/lib/actions/auth";
import { requireStaff } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Más opciones" };

/** "Más" tab of the phone bottom bar: the sections that do not fit in it. */
export default function AdminMorePage() {
  return (
    <>
      <AdminPageHeader title="Más" />
      <div className="flex flex-col gap-4 px-4 pt-5 lg:px-8">
        <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-white" />}>
          <MoreLinks />
        </Suspense>
        <ProfileCard>
          <ProfileRow icon={User} value="Mi perfil" href="/perfil" />
          <form action={signOut}>
            <ProfileRowButton icon={LogOut} value="Cerrar sesión" tone="danger" />
          </form>
        </ProfileCard>
      </div>
    </>
  );
}

async function MoreLinks() {
  const session = await requireStaff();
  return <AdminMoreLinks isAdmin={session.role === "admin"} />;
}
