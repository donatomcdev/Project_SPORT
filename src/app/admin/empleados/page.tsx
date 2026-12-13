import { Lock, Plus, Search } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminPageHeader } from "@/components/admin/admin-header";
import { EmployeeRoleButton } from "@/components/admin/customer-actions";
import { requireAdmin } from "@/lib/auth/session";
import { searchProfiles } from "@/lib/data/admin";
import { initials } from "@/lib/initials";
import { formatPhone } from "@/lib/phone";

export const metadata: Metadata = { title: "Empleados" };

/** A5 · employees, admin only (RF-14, set_user_role). */
export default function EmployeesPage({ searchParams }: PageProps<"/admin/empleados">) {
  return (
    <Suspense fallback={<div className="m-4 h-96 animate-pulse rounded-2xl bg-white" />}>
      <Employees searchParams={searchParams} />
    </Suspense>
  );
}

async function Employees({ searchParams }: Pick<PageProps<"/admin/empleados">, "searchParams">) {
  const session = await requireAdmin();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.slice(0, 60) : "";
  const [staff, found] = await Promise.all([
    searchProfiles({ roles: ["admin", "employee"] }),
    q.trim().length >= 2 ? searchProfiles({ query: q, limit: 8 }) : Promise.resolve([]),
  ]);

  return (
    <>
      <AdminPageHeader title="Empleados" subtitle="Solo el administrador ve esta sección" />
      <div className="flex flex-col gap-3 px-4 pt-4 lg:max-w-xl lg:px-8">
        <section className="flex flex-col gap-1 rounded-2xl bg-white p-4 shadow-card">
          <h2 className="pb-2 font-display text-xs text-ink-500 not-italic">
            Equipo · {staff.length} {staff.length === 1 ? "persona" : "personas"}
          </h2>
          <ul className="flex flex-col divide-y divide-ink-100">
            {staff.map((p) => {
              const me = p.id === session.id;
              const name = p.fullName || "Sin nombre";
              return (
                <li key={p.id} className="flex items-center gap-3 py-2.5">
                  <span className={`flex size-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${p.role === "admin" ? "bg-brand-red text-white" : "bg-pitch-900 text-fire-yellow"}`}>
                    {initials(name)}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-[15px] font-semibold text-ink-900">{name}{me && " (tú)"}</span>
                    <span className="text-xs text-ink-500">{p.phone ? formatPhone(p.phone) : "Sin celular"}</span>
                  </span>
                  {p.role === "admin" ? (
                    <span className="rounded-full bg-fire-soft px-2.5 py-1 font-display text-[11px] text-brand-red not-italic">Administrador</span>
                  ) : (
                    <EmployeeRoleButton userId={p.id} name={name} employee compact />
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-card">
          <h2 className="font-display text-[22px] leading-none text-ink-900">Agregar empleado</h2>
          <p className="text-sm text-ink-500">Busca a una persona que ya tenga cuenta de cliente y dale el rol de empleado.</p>
          <form action="/admin/empleados" className="relative">
            <Search className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-500" aria-hidden />
            <input
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Nombre o celular"
              aria-label="Buscar cliente"
              className="h-12 w-full rounded-xl border-[1.5px] border-ink-200 pr-4 pl-12 text-base outline-none focus-visible:border-green-700"
            />
          </form>
          {found.length > 0 && (
            <ul className="flex flex-col gap-2">
              {found.map((p) => (
                <li key={p.id} className="flex flex-col gap-3 rounded-xl bg-green-50 p-3">
                  <span className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-full bg-white text-sm font-semibold text-green-700">
                      {initials(p.fullName)}
                    </span>
                    <span className="flex flex-col">
                      <span className="text-sm font-semibold text-ink-900">{p.fullName || "Sin nombre"}</span>
                      <span className="text-xs text-ink-500">Cliente · {p.bookings} reservas</span>
                    </span>
                  </span>
                  <EmployeeRoleButton userId={p.id} name={p.fullName || "esta persona"} employee={false} />
                </li>
              ))}
            </ul>
          )}
          {q.trim().length >= 2 && found.length === 0 && <p className="text-sm text-ink-500">No encontramos clientes con ese nombre o celular.</p>}
        </section>

        <section className="flex flex-col gap-2 rounded-2xl bg-white p-4 shadow-card">
          <h2 className="text-sm font-semibold text-ink-900">Qué puede hacer un empleado</h2>
          <p className="flex items-center gap-2 text-sm text-ink-700"><Plus className="size-4 text-green-700" aria-hidden /> Agenda, reservas manuales y comprobantes</p>
          <p className="flex items-center gap-2 text-sm text-ink-700"><Plus className="size-4 text-green-700" aria-hidden /> Clientes, configuración y reportes</p>
          <p className="flex items-center gap-2 text-sm text-ink-500"><Lock className="size-4" aria-hidden /> Gestionar empleados (solo el administrador)</p>
        </section>
      </div>
    </>
  );
}
