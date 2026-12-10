import { Suspense } from "react";

import { Logo } from "@/components/brand/logo";
import { requireAdmin, requireStaff } from "@/lib/auth/session";

/** Header of a staff page: dark on phones (A1 celular), plain title on desktop. */
export function AdminPageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header className="flex items-center gap-3 rounded-b-[28px] bg-pitch-900 px-4 pt-5 pb-6 text-white lg:rounded-none lg:bg-transparent lg:px-8 lg:pt-8 lg:pb-4 lg:text-pitch-900">
      <span className="lg:hidden">
        <Logo width={32} />
      </span>
      <div className="flex flex-col gap-0.5">
        <h1 className="font-display text-[32px] leading-none">{title}</h1>
        <p className="text-xs leading-[1.4] text-green-100 lg:text-sm lg:text-ink-500">
          {subtitle ?? "Panel del personal"}
        </p>
      </div>
    </header>
  );
}

async function StaffGuard({ adminOnly }: { adminOnly?: boolean }) {
  if (adminOnly) await requireAdmin();
  else await requireStaff();
  return null;
}

/** Server-side role check for a staff page (renders nothing). */
export function RoleGuard({ adminOnly }: { adminOnly?: boolean }) {
  return (
    <Suspense>
      <StaffGuard adminOnly={adminOnly} />
    </Suspense>
  );
}
