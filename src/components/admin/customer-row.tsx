import { ChevronRight } from "lucide-react";
import Link from "next/link";

import type { CustomerItem } from "@/lib/data/admin";
import { initials } from "@/lib/initials";
import { formatPhone } from "@/lib/phone";
import { cn } from "@/lib/utils";

import { BlockButton } from "./customer-actions";

/** "●●○ 2 de 3 faltas" (RN-14). */
export function NoShowDots({ count, threshold }: { count: number; threshold: number }) {
  const danger = count > 0;
  return (
    <span className={cn("flex items-center gap-1.5 text-xs", danger ? "text-state-noshow" : "text-ink-500")}>
      <span className="flex gap-0.5" aria-hidden>
        {Array.from({ length: threshold }, (_, i) => (
          <span key={i} className={cn("size-2 rounded-full", i < count ? "bg-state-noshow" : "bg-ink-200")} />
        ))}
      </span>
      {count} de {threshold} faltas
    </span>
  );
}

/** A4 · one customer in the list. Blocked customers get a red card with "Desbloquear". */
export function CustomerRow({ c, threshold }: { c: CustomerItem; threshold: number }) {
  const name = c.fullName || "Sin nombre";
  const info = (
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="truncate text-[15px] font-semibold text-ink-900">{name}</span>
      <span className="truncate text-xs text-ink-500">
        {c.phone ? formatPhone(c.phone) : "Sin celular"} · {c.bookings} {c.bookings === 1 ? "reserva" : "reservas"}
      </span>
      <NoShowDots count={c.noShowCount} threshold={threshold} />
    </span>
  );
  const avatar = (
    <span
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
        c.isBlocked ? "bg-red-50 text-state-noshow" : "bg-green-50 text-green-700",
      )}
    >
      {initials(name)}
    </span>
  );

  if (c.isBlocked) {
    return (
      <li className="flex flex-col gap-3 rounded-2xl border-[1.5px] border-state-noshow bg-white p-4 shadow-card">
        <Link href={`/admin/clientes/${c.id}`} className="flex items-center gap-3">
          {avatar}
          {info}
        </Link>
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 font-display text-[11px] text-state-noshow not-italic">
            <span className="size-1.5 rounded-full bg-state-noshow" aria-hidden />
            Cuenta bloqueada
          </span>
          <BlockButton userId={c.id} name={name} blocked />
        </div>
      </li>
    );
  }

  return (
    <li>
      <Link href={`/admin/clientes/${c.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-card hover:bg-ink-100/50">
        {avatar}
        {info}
        <ChevronRight className="size-5 text-ink-300" aria-hidden />
      </Link>
    </li>
  );
}
