import Link from "next/link";
import { Suspense } from "react";

import { Avatar } from "@/components/profile/avatar";
import { BrandMark } from "@/components/brand/brand-mark";
import { homeForRole } from "@/lib/auth/paths";
import { getSessionProfile } from "@/lib/auth/session";

const pillClass =
  "flex h-11 items-center rounded-full border-[1.5px] border-white/80 px-4 text-sm font-semibold text-white transition-colors hover:bg-white hover:text-pitch-900";

async function AccountLink() {
  const session = await getSessionProfile();
  if (!session) {
    return (
      <Link href="/login" className={pillClass}>
        Ingresar
      </Link>
    );
  }
  return (
    <Link href={homeForRole(session.role)} className={`${pillClass} gap-2 pl-1.5`}>
      <Avatar url={session.avatarUrl} name={session.fullName} email={session.email} className="size-8 bg-brand-red text-xs font-semibold text-white" />
      {session.role === "customer" ? "Mi cuenta" : "Panel"}
    </Link>
  );
}

/** P1 · Inicio header: brand on the left, account button on the right. */
export function PublicHeader() {
  return (
    <div className="flex items-center justify-between gap-3">
      <BrandMark caption="Cancha de futsal" />
      <Suspense
        fallback={
          <Link href="/login" className={pillClass}>
            Ingresar
          </Link>
        }
      >
        <AccountLink />
      </Suspense>
    </div>
  );
}
