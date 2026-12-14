import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BackHeader } from "@/components/admin/back-header";
import { BlockButton, DeleteCustomerButton } from "@/components/admin/customer-actions";
import { Avatar } from "@/components/profile/avatar";
import { NoShowDots } from "@/components/admin/customer-row";
import { BLOCK_TONES } from "@/components/admin/tones";
import { agendaTone, TONE_LABELS } from "@/lib/admin/agenda";
import { requireStaff } from "@/lib/auth/session";
import { getCustomer, getCustomerBookings } from "@/lib/data/admin";
import { getCourtInfo } from "@/lib/data/court";
import { formatLaPaz, formatTimeLaPaz } from "@/lib/dates";
import { formatPhone } from "@/lib/phone";
import { waLink } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

/** Customer history, no-shows and block/unblock (RF-14). */
export default function CustomerPage({ params }: PageProps<"/admin/clientes/[id]">) {
  return (
    <Suspense fallback={<div className="m-4 h-96 animate-pulse rounded-2xl bg-white" />}>
      <Customer params={params} />
    </Suspense>
  );
}

async function Customer({ params }: Pick<PageProps<"/admin/clientes/[id]">, "params">) {
  const session = await requireStaff();
  const { id } = await params;
  const [c, bookings, court] = await Promise.all([getCustomer(id), getCustomerBookings(id), getCourtInfo()]);
  if (!c) notFound();
  const name = c.fullName || "Sin nombre";
  const wa = waLink(c.phone);

  return (
    <>
      <BackHeader href="/admin/clientes" title={name} />
      <div className="flex flex-col gap-3 px-4 pt-4 lg:max-w-2xl lg:px-8">
        <section className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-card">
          <Avatar url={c.avatarUrl} name={name} className="size-16 self-center bg-green-50 text-xl font-semibold text-green-700" />
          <dl className="flex flex-col gap-2.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-700">Celular</dt>
              <dd className="font-semibold text-ink-900">
                {wa ? (
                  <a href={wa} target="_blank" rel="noopener noreferrer" className="text-green-700 underline-offset-2 hover:underline">
                    {formatPhone(c.phone)}
                  </a>
                ) : (
                  "Sin celular"
                )}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-700">Reservas</dt>
              <dd className="font-semibold text-ink-900">{c.bookings}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-700">Inasistencias</dt>
              <dd><NoShowDots count={c.noShowCount} threshold={court.noShowBlockThreshold} /></dd>
            </div>
          </dl>
          {c.role === "customer" && (
            <div className="flex items-center justify-between gap-2 border-t border-ink-100 pt-3">
              <span className={cn("text-sm font-semibold", c.isBlocked ? "text-state-noshow-ink" : "text-state-confirmed")}>
                {c.isBlocked ? "Cuenta bloqueada" : "Cuenta activa"}
              </span>
              <BlockButton userId={c.id} name={name} blocked={c.isBlocked} />
            </div>
          )}
          {c.role === "customer" && session.role === "admin" && <DeleteCustomerButton userId={c.id} name={name} />}
        </section>

        <h2 className="pt-2 font-display text-xs text-ink-500 not-italic">Historial</h2>
        <ul className="flex flex-col gap-2">
          {bookings.map((b) => {
            const tone = agendaTone(b);
            return (
              <li key={b.id}>
                <Link
                  href={`/admin/reservas/${b.id}`}
                  className={cn("flex items-center justify-between gap-2 rounded-xl border-l-4 px-3.5 py-3", BLOCK_TONES[tone].block)}
                >
                  <span className="flex flex-col">
                    <span className="text-sm font-semibold text-ink-900 capitalize">{formatLaPaz(b.startsAt, "EEE d MMM yyyy")}</span>
                    <span className="text-xs text-ink-700">
                      {formatTimeLaPaz(b.startsAt)} – {formatTimeLaPaz(b.endsAt)} · {b.code}
                    </span>
                  </span>
                  <span className={cn("font-display text-[11px] not-italic", BLOCK_TONES[tone].label)}>{TONE_LABELS[tone]}</span>
                </Link>
              </li>
            );
          })}
          {bookings.length === 0 && <li className="text-sm text-ink-500">Todavía no tiene reservas.</li>}
        </ul>
      </div>
    </>
  );
}
