import { Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AdminPageHeader } from "@/components/admin/admin-header";
import { CustomerRow } from "@/components/admin/customer-row";
import { requireStaff } from "@/lib/auth/session";
import { countCustomers, searchProfiles } from "@/lib/data/admin";
import { getCourtInfo } from "@/lib/data/court";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Clientes" };

type Filter = "todos" | "faltas" | "bloqueados";

/** A4 · customers: search, no-shows, block/unblock (RF-14). */
export default function CustomersPage({ searchParams }: PageProps<"/admin/clientes">) {
  return (
    <Suspense fallback={<div className="m-4 h-96 animate-pulse rounded-2xl bg-white" />}>
      <Customers searchParams={searchParams} />
    </Suspense>
  );
}

async function Customers({ searchParams }: Pick<PageProps<"/admin/clientes">, "searchParams">) {
  await requireStaff();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.slice(0, 60) : "";
  const filter: Filter = params.f === "faltas" || params.f === "bloqueados" ? params.f : "todos";
  const [customers, counts, court] = await Promise.all([
    searchProfiles({ query: q, filter }),
    countCustomers(),
    getCourtInfo(),
  ]);

  const href = (f: Filter) => `/admin/clientes?${new URLSearchParams({ ...(q ? { q } : {}), ...(f !== "todos" ? { f } : {}) })}`;

  return (
    <>
      <AdminPageHeader title="Clientes" subtitle={`${counts.total} registrados · ${counts.blocked} bloqueados`}>
        <form action="/admin/clientes" className="relative lg:max-w-md">
          {filter !== "todos" && <input type="hidden" name="f" value={filter} />}
          <Search className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-500" aria-hidden />
          <input
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Buscar por nombre o celular"
            aria-label="Buscar cliente"
            className="h-12 w-full rounded-xl bg-white pr-4 pl-12 text-base text-ink-900 outline-none placeholder:text-ink-500 lg:shadow-card"
          />
        </form>
        <nav className="flex gap-2 overflow-x-auto" aria-label="Filtros">
          <Chip href={href("todos")} active={filter === "todos"}>Todos</Chip>
          <Chip href={href("faltas")} active={filter === "faltas"}>Con faltas</Chip>
          <Chip href={href("bloqueados")} active={filter === "bloqueados"}>Bloqueados · {counts.blocked}</Chip>
        </nav>
      </AdminPageHeader>

      <ul className="grid gap-3 px-4 pt-4 lg:grid-cols-2 lg:px-8">
        {customers.map((c) => (
          <CustomerRow key={c.id} c={c} threshold={court.noShowBlockThreshold} />
        ))}
        {customers.length === 0 && (
          <li className="rounded-2xl bg-white px-4 py-8 text-center text-sm text-ink-500 shadow-card lg:col-span-full">
            {q ? `No hay clientes que coincidan con “${q}”.` : "No hay clientes en esta lista."}
          </li>
        )}
      </ul>
    </>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold",
        active ? "bg-white text-ink-900 lg:bg-pitch-900 lg:text-white" : "bg-pitch-800 text-white lg:bg-white lg:text-ink-700 lg:shadow-card",
      )}
    >
      {children}
    </Link>
  );
}
