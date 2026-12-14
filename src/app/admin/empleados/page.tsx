import { Lock, Plus } from "lucide-react";
import { Suspense } from "react";

import { AdminPageHeader } from "@/components/admin/admin-header";
import { AdminRoleButton, EmployeeRoleButton } from "@/components/admin/customer-actions";
import { LiveSearch } from "@/components/admin/live-search";
import { Avatar } from "@/components/profile/avatar";
import { requireAdmin } from "@/lib/auth/session";
import { searchProfiles } from "@/lib/data/admin";
import { formatPhone } from "@/lib/phone";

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
      <AdminPageHeader title="Empleados" subtitle="Solo los administradores ven esta sección" />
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
                <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
                  <Avatar url={p.avatarUrl} name={name} className={`size-11 text-sm font-semibold ${p.role === "admin" ? "bg-brand-red text-white" : "bg-pitch-900 text-fire-yellow"}`} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-[15px] font-semibold text-ink-900">{name}{me && " (tú)"}</span>
                    <span className="text-xs text-ink-500">{p.phone ? formatPhone(p.phone) : "Sin celular"}</span>
                  </span>
                  {p.role === "admin" && (
                    <span className="rounded-full bg-fire-soft px-2.5 py-1 font-display text-[11px] text-brand-red not-italic">Administrador</span>
                  )}
                  {!me && (
                    <span className="flex basis-full justify-end gap-2 sm:basis-auto">
                      <AdminRoleButton userId={p.id} name={name} admin={p.role === "admin"} />
                      {p.role !== "admin" && <EmployeeRoleButton userId={p.id} name={name} employee compact />}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-card">
          <h2 className="font-display text-[22px] leading-none text-ink-900">Agregar empleado</h2>
          <p className="text-sm text-ink-500">Busca a una persona que ya tenga cuenta de cliente y dale el rol de empleado.</p>
          <LiveSearch
            placeholder="Nombre o celular"
            label="Buscar cliente"
            inputClassName="border-[1.5px] border-ink-200 focus-visible:border-green-700"
          />
          {found.length > 0 && (
            <ul className="flex flex-col gap-2">
              {found.map((p) => (
                <li key={p.id} className="flex flex-col gap-3 rounded-xl bg-green-50 p-3">
                  <span className="flex items-center gap-3">
                    <Avatar url={p.avatarUrl} name={p.fullName} className="size-10 bg-white text-sm font-semibold text-green-700" />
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
          <p className="flex items-center gap-2 text-sm text-ink-500"><Lock className="size-4" aria-hidden /> Gestionar empleados y administradores (solo administradores)</p>
        </section>
      </div>
    </>
  );
}
