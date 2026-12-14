import { ArrowDownLeft, Banknote, ChartColumn, Clock, FileWarning, PiggyBank, UserX } from "lucide-react";

import { formatBs } from "@/lib/money";
import type { ExportDoc } from "@/lib/reports/export";
import { WEEKDAY_NAMES, type Heatmap } from "@/lib/reports/occupancy";
import { GROUP_LABELS, percentChange, periodLabel, type ReportGroup, type ReportRange } from "@/lib/reports/range";
import type { BookingsSummary, IncomeRow } from "@/lib/rpc/reports";
import { cn } from "@/lib/utils";

import { IncomeChart, IncomeLegend, type IncomePoint } from "./income-chart";
import { OccupancyHeatmap } from "./occupancy-heatmap";

/* A7 · Reportes: the content of each tab and its Excel/PDF table (RF-16). */

export function ErrorNote({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
      {message}
    </p>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  note,
  tone = "light",
  noteClass,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  note?: string;
  tone?: "light" | "dark";
  noteClass?: string;
}) {
  const dark = tone === "dark";
  return (
    <div className={cn("flex min-w-0 flex-col gap-2 rounded-2xl p-4 shadow-card", dark ? "bg-pitch-900 text-white" : "bg-white")}>
      <div className="flex items-center gap-2">
        <span className={cn("flex size-8 items-center justify-center rounded-lg", dark ? "bg-pitch-800 text-fire-yellow" : "bg-ink-100 text-ink-700")}>
          <Icon className="size-4" aria-hidden />
        </span>
        <span className={cn("text-sm", dark ? "text-green-100" : "text-ink-700")}>{label}</span>
      </div>
      <span className="truncate font-display text-[26px] leading-none lg:text-[30px]">{value}</span>
      {note && <span className={cn("text-xs", dark ? "text-fire-yellow" : "text-ink-500", noteClass)}>{note}</span>}
    </div>
  );
}

function Card({ title, subtitle, action, children }: { title: string; subtitle?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-2xl bg-white p-4 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold text-ink-900">{title}</h2>
          {subtitle && <p className="text-xs text-ink-500">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function IncomeTab({
  rows,
  group,
  range,
  prevCollected,
  late,
}: {
  rows: IncomeRow[];
  group: ReportGroup;
  range: ReportRange;
  prevCollected: number;
  late: number;
}) {
  const sum = (k: keyof Omit<IncomeRow, "periodStart">) => rows.reduce((s, r) => s + r[k], 0);
  const collected = sum("collected");
  const retained = sum("retainedDeposits");
  const refunds = sum("refunds");
  const net = sum("net");
  const change = percentChange(collected, prevCollected);
  const points: IncomePoint[] = rows.map((r) => ({
    label: periodLabel(r.periodStart, group, range),
    retained: Math.max(0, r.retainedDeposits),
    played: Math.max(0, r.net - r.retainedDeposits),
    net: r.net,
    bookings: r.paidBookings,
  }));

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          icon={Banknote}
          label="Cobrado"
          value={formatBs(collected)}
          note={change === null ? "Sin datos del periodo anterior" : `${change > 0 ? "+" : ""}${change} % vs periodo anterior`}
          noteClass={change === null ? undefined : change >= 0 ? "text-state-confirmed" : "text-state-noshow-ink"}
        />
        <Stat icon={PiggyBank} label="Adelantos retenidos" value={formatBs(retained)} note={`${late} ${late === 1 ? "cancelación tardía" : "cancelaciones tardías"}`} noteClass="text-state-pending-ink" />
        <Stat icon={ArrowDownLeft} label="Devoluciones" value={formatBs(refunds)} note="Adelantos devueltos o por devolver" />
        <Stat icon={ChartColumn} label="Neto" value={formatBs(net)} note="Cobrado − devoluciones" tone="dark" />
      </div>
      <Card title={`Ingresos por ${GROUP_LABELS[group].toLowerCase()}`} action={<IncomeLegend />}>
        {rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-500">No hay cobros en este rango.</p>
        ) : (
          <IncomeChart points={points} />
        )}
      </Card>
    </>
  );
}

export function BookingsTab({ s }: { s: BookingsSummary }) {
  const reasons = [
    ["Por el cliente", s.cancelledByCustomer, "bg-state-cancelled"],
    ["Por el personal", s.cancelledByStaff, "bg-pitch-800"],
    ["Expiradas sin pago", s.expired, "bg-state-pending"],
    ["Comprobante inválido", s.invalidReceipt, "bg-state-noshow"],
  ] as const;
  const maxReason = Math.max(1, ...reasons.map(([, n]) => n));
  const pct = (n: number) => (s.total ? `${Math.round((100 * n) / s.total)} % del total` : undefined);
  const hours = s.bookedHours.toLocaleString("es-BO", { maximumFractionDigits: 1 });

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={ChartColumn} label="Reservas" value={String(s.total)} note={`${s.pending} pendientes de pago`} />
        <Stat icon={Banknote} label="Confirmadas" value={String(s.confirmed)} note={pct(s.confirmed)} noteClass="text-state-confirmed" />
        <Stat icon={FileWarning} label="Canceladas" value={String(s.cancelled)} note={pct(s.cancelled)} />
        <Stat icon={Clock} label="Horas reservadas" value={`${hours} h`} note="De reservas confirmadas" tone="dark" />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Card title="Cancelaciones por motivo" subtitle={`${s.cancelled} en total`}>
          <ul className="flex flex-col gap-3">
            {reasons.map(([label, n, color]) => (
              <li key={label} className="flex flex-col gap-1.5">
                <div className="flex justify-between text-sm">
                  <span className="text-ink-700">{label}</span>
                  <span className="font-semibold text-ink-900">{n}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-ink-100">
                  <div className={cn("h-full rounded-full", color)} style={{ width: `${(100 * n) / maxReason}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Atención" subtitle="Lo que conviene revisar">
          <ul className="flex flex-col divide-y divide-ink-100">
            <li className="flex items-center gap-3 py-2.5">
              <span className="flex size-9 items-center justify-center rounded-lg bg-red-50 text-state-noshow-ink">
                <UserX className="size-4" aria-hidden />
              </span>
              <span className="flex-1 text-sm text-ink-700">Inasistencias</span>
              <span className="text-lg font-semibold text-ink-900">{s.noShows}</span>
            </li>
            <li className="flex items-center gap-3 py-2.5">
              <span className="flex size-9 items-center justify-center rounded-lg bg-fire-soft text-state-pending-ink">
                <Clock className="size-4" aria-hidden />
              </span>
              <span className="flex-1 text-sm text-ink-700">Cancelaciones tardías (adelanto retenido)</span>
              <span className="text-lg font-semibold text-ink-900">{s.lateCancellations}</span>
            </li>
          </ul>
        </Card>
      </div>
    </>
  );
}

export function OccupancyTab({ heatmap }: { heatmap: Heatmap }) {
  const b = heatmap.busiest;
  const hint = b
    ? `La franja más llena: ${WEEKDAY_NAMES[b.weekday].toLowerCase()} a las ${String(b.hour).padStart(2, "0")}:00 (${b.pct} %).`
    : "Todavía no hay reservas confirmadas en este rango.";
  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:max-w-xl">
        <Stat icon={ChartColumn} label="Ocupación" value={heatmap.overall === null ? "—" : `${heatmap.overall} %`} note="Horarios abiertos que se reservaron" tone="dark" />
        <Stat icon={Clock} label="Hora pico" value={b ? `${String(b.hour).padStart(2, "0")}:00` : "—"} note={b ? WEEKDAY_NAMES[b.weekday] : undefined} />
      </div>
      <Card title="Ocupación por franja" subtitle={hint}>
        <OccupancyHeatmap heatmap={heatmap} />
      </Card>
    </>
  );
}

export function incomeExport(rows: IncomeRow[], group: ReportGroup, range: ReportRange, fileName: string, subtitle: string): ExportDoc {
  const total = (k: keyof Omit<IncomeRow, "periodStart">) => rows.reduce((s, r) => s + r[k], 0);
  return {
    fileName,
    title: "Ingresos",
    subtitle,
    tables: [
      {
        title: `Por ${GROUP_LABELS[group].toLowerCase()}`,
        columns: [
          { header: "Periodo" },
          { header: "Reservas pagadas", kind: "number" },
          { header: "Cobrado", kind: "money" },
          { header: "Adelantos retenidos", kind: "money" },
          { header: "Devoluciones", kind: "money" },
          { header: "Neto", kind: "money" },
        ],
        rows: [
          ...rows.map((r) => [periodLabel(r.periodStart, group, range), r.paidBookings, r.collected, r.retainedDeposits, r.refunds, r.net]),
          ["Total", total("paidBookings"), total("collected"), total("retainedDeposits"), total("refunds"), total("net")],
        ],
      },
    ],
  };
}

export function bookingsExport(s: BookingsSummary, fileName: string, subtitle: string): ExportDoc {
  return {
    fileName,
    title: "Reservas y cancelaciones",
    subtitle,
    tables: [
      {
        title: "Resumen",
        columns: [{ header: "Concepto" }, { header: "Cantidad", kind: "number" }],
        rows: [
          ["Reservas", s.total],
          ["Confirmadas", s.confirmed],
          ["Pendientes de pago", s.pending],
          ["Canceladas", s.cancelled],
          ["· Por el cliente", s.cancelledByCustomer],
          ["· Por el personal", s.cancelledByStaff],
          ["· Expiradas sin pago", s.expired],
          ["· Comprobante inválido", s.invalidReceipt],
          ["Cancelaciones tardías", s.lateCancellations],
          ["Inasistencias", s.noShows],
          ["Horas reservadas", s.bookedHours],
        ],
      },
    ],
  };
}

export function occupancyExport(h: Heatmap, fileName: string, subtitle: string): ExportDoc {
  return {
    fileName,
    title: "Ocupación",
    subtitle: `${subtitle} · ocupación total ${h.overall ?? 0} %`,
    tables: [
      {
        title: "Por día y hora",
        columns: [{ header: "Día" }, ...h.hours.map((hr) => ({ header: `${String(hr).padStart(2, "0")}:00`, kind: "percent" as const }))],
        rows: h.days.map((d) => [d.name, ...d.cells.map((c) => (c.pct === null ? "—" : c.pct))]),
      },
    ],
  };
}
