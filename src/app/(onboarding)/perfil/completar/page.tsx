import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthShell } from "@/components/auth/auth-shell";
import { FormSkeleton } from "@/components/auth/form-skeleton";
import { ProfileForm } from "@/components/profile/profile-form";
import { homeForRole, safeNextPath } from "@/lib/auth/paths";
import { requireUser } from "@/lib/auth/session";
import { formatLocalPhone } from "@/lib/phone";

export const metadata: Metadata = { title: "Completa tu perfil" };

/** C5 · Completar perfil: forced when a customer has no phone (RN-18, RF-03). */
export default function CompleteProfilePage({ searchParams }: PageProps<"/perfil/completar">) {
  return (
    <AuthShell
      centered
      title="Un último paso"
      subtitle="Necesitamos tu celular para confirmarte las reservas y avisarte si algo cambia."
    >
      <Suspense fallback={<FormSkeleton />}>
        <CompleteProfile searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function CompleteProfile({ searchParams }: Pick<PageProps<"/perfil/completar">, "searchParams">) {
  const [session, params] = await Promise.all([requireUser("/perfil/completar"), searchParams]);
  const nextParam = typeof params.next === "string" ? params.next : null;
  const next = safeNextPath(nextParam) ?? homeForRole(session.role);

  return (
    <>
      {session.provider === "google" && (
        <div className="flex items-center gap-3 rounded-xl bg-ink-100 px-3.5 py-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- static brand SVG */}
          <img src="/brand/google.svg" alt="" width={20} height={20} />
          <div className="flex min-w-0 flex-col">
            <span className="text-xs leading-[1.4] text-ink-500">Conectado con Google</span>
            <span className="truncate text-sm leading-[1.35] font-semibold text-ink-900">{session.email}</span>
          </div>
        </div>
      )}
      <ProfileForm
        defaultValues={{ fullName: session.fullName, phone: formatLocalPhone(session.phone) }}
        next={next}
        submitLabel="Guardar y continuar"
      />
    </>
  );
}
