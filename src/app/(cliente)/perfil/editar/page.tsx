import type { Metadata } from "next";
import { Suspense } from "react";

import { FormSkeleton } from "@/components/auth/form-skeleton";
import { PageHeader } from "@/components/layout/page-header";
import { ProfileForm } from "@/components/profile/profile-form";
import { requireUser } from "@/lib/auth/session";
import { formatLocalPhone } from "@/lib/phone";

export const metadata: Metadata = { title: "Editar perfil" };

export default function EditProfilePage() {
  return (
    <>
      <PageHeader title="Mis datos" subtitle="Tu nombre y celular para las reservas." />
      <div className="flex flex-1 flex-col px-4 pt-5 pb-6">
        <Suspense fallback={<FormSkeleton />}>
          <EditProfile />
        </Suspense>
      </div>
    </>
  );
}

async function EditProfile() {
  const session = await requireUser("/perfil/editar");
  return (
    <ProfileForm
      defaultValues={{ fullName: session.fullName, phone: formatLocalPhone(session.phone) }}
      next="/perfil"
      submitLabel="Guardar cambios"
    />
  );
}
