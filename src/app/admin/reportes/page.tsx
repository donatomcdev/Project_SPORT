import { Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AdminPageHeader } from "@/components/admin/admin-header";
import {
  BookingsTab,
  bookingsExport,
  ErrorNote,
  IncomeTab,
  incomeExport,
  OccupancyTab,
  occupancyExport,
} from "@/components/admin/reports/report-tabs";
import { ReportToolbar } from "@/components/admin/reports/report-toolbar";
import { requireStaff } from "@/lib/auth/session";
import type { ExportDoc } from "@/lib/reports/export";
import { buildHeatmap } from "@/lib/reports/occupancy";
import { GROUP_LABELS, parseGroup, parseRange, previousRange, rangeLabel } from "@/lib/reports/range";
import { getBookingsSummary, getIncomeReport, getOccupancyReport } from "@/lib/rpc/reports";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Reportes" };

type Tab = "ingresos" | "reservas" | "ocupacion";
const TAB_LABELS: Record<Tab, string> = { ingresos: "Ingresos", reservas: "Reservas", ocupacion: "Ocupación" };

/** A7 · Reportes (RF-16). Ingresos only for the admin (SPEC §2). */
export default function ReportsPage({ searchParams }: PageProps<"/admin/reportes">) {
  return (
    <Suspense fallback={<div className="m-4 h-96 animate-pulse rounded-2xl bg-white" />}>
      <Reports searchParams={searchParams} />
    </Suspense>
  );
}

async function Reports({ searchParams }: Pick<PageProps<"/admin/reportes">, "searchParams">) {
  const session = await requireStaff();
  const isAdmin = session.role === "admin";
  const params = await searchParams;
  const range = parseRange(params.desde, params.hasta);
  const group = parseGroup(params.g, range);
  const tabs: Tab[] = isAdmin ? ["ingresos", "reservas", "ocupacion"] : ["reservas", "ocupacion"];
  const tab: Tab = tabs.includes(params.tab as Tab) ? (params.tab as Tab) : tabs[0];

  const supabase = await createClient();
  let body: React.ReactNode;
  let exportDoc: ExportDoc | null = null;
  const base = `vicos-sport-${tab}-${range.from}_${range.to}`;
  const subtitle = `Vico's Sport · ${rangeLabel(range)}`;

  if (tab === "ingresos") {
    const [income, previous, summary] = await Promise.all([
      getIncomeReport(supabase, range, group),
      getIncomeReport(supabase, previousRange(range), "month"),
      getBookingsSummary(supabase, range),
    ]);
    if (income.error !== null) body = <ErrorNote message={income.error} />;
    else {
      const prevCollected = previous.data?.reduce((s, r) => s + r.collected, 0) ?? 0;
      body = <IncomeTab rows={income.data} group={group} range={range} prevCollected={prevCollected} late={summary.data?.lateCancellations ?? 0} />;
      exportDoc = incomeExport(income.data, group, range, `${base}`, `${subtitle} · por ${GROUP_LABELS[group].toLowerCase()}`);
    }
  } else if (tab === "reservas") {
    const summary = await getBookingsSummary(supabase, range);
    if (summary.error !== null) body = <ErrorNote message={summary.error} />;
    else {
      body = <BookingsTab s={summary.data} />;
      exportDoc = bookingsExport(summary.data, base, subtitle);
    }
  } else {
    const occupancy = await getOccupancyReport(supabase, range);
    if (occupancy.error !== null) body = <ErrorNote message={occupancy.error} />;
    else {
      const heatmap = buildHeatmap(occupancy.data);
      body = <OccupancyTab heatmap={heatmap} />;
      exportDoc = occupancyExport(heatmap, base, subtitle);
    }
  }

  const href = (t: Tab) => {
    const q = new URLSearchParams({ tab: t, desde: range.from, hasta: range.to, g: group });
    return `/admin/reportes?${q.toString()}`;
  };

  return (
    <>
      <AdminPageHeader title="Reportes" subtitle="Montos en bolivianos · fechas en hora de La Paz">
        <ReportToolbar range={range} group={group} showGroup={tab === "ingresos"} exportDoc={exportDoc} />
        <nav className="flex gap-1 rounded-full bg-pitch-800 p-1 lg:w-fit lg:bg-white lg:shadow-card" aria-label="Reportes">
          {tabs.map((t) => (
            <Link
              key={t}
              href={href(t)}
              aria-current={tab === t ? "page" : undefined}
              className={cn(
                "flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold lg:flex-none",
                tab === t ? "bg-white text-ink-900 lg:bg-pitch-900 lg:text-white" : "text-green-100 lg:text-ink-700",
              )}
            >
              {TAB_LABELS[t]}
              {t === "ingresos" && <Lock className="size-3.5 text-brand-red" aria-label="Solo administrador" />}
            </Link>
          ))}
        </nav>
      </AdminPageHeader>
      <div className="flex flex-col gap-3 px-4 pt-4 lg:px-8">
        <p className="text-xs text-ink-500">
          {rangeLabel(range)} · según la fecha de juego de cada reserva
        </p>
        {body}
      </div>
    </>
  );
}
