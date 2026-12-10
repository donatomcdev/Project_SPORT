import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { PasswordForm } from "@/components/profile/password-form";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Cambiar contraseña" };

/** Also the landing page of the password-recovery e-mail (via /auth/callback). */
export default function ChangePasswordPage() {
  return (
    <>
      <PageHeader title="Contraseña" subtitle="Crea una contraseña nueva para tu cuenta." />
      <div className="flex flex-col px-4 pt-5 pb-6">
        <Suspense>
          <Guard />
        </Suspense>
        <PasswordForm />
      </div>
    </>
  );
}

async function Guard() {
  await requireUser("/perfil/contrasena");
  return null;
}
