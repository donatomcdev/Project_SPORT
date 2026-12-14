"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { formatBs, formatBsShort } from "@/lib/money";

export type IncomePoint = { label: string; played: number; retained: number; net: number; bookings: number };

const GREEN = "#16a34a";
const ORANGE = "#ff7a1a";

function ChartTooltip({ active, payload }: { active?: boolean; payload?: { payload: IncomePoint }[] }) {
  const p = payload?.[0]?.payload;
  if (!active || !p) return null;
  return (
    <div className="rounded-lg bg-pitch-900 px-3 py-2 text-white shadow-card">
      <p className="text-xs text-green-100">{p.label}</p>
      <p className="text-sm font-semibold">{formatBs(p.net)}</p>
      <p className="text-xs text-green-100">
        {p.bookings} {p.bookings === 1 ? "reserva pagada" : "reservas pagadas"}
        {p.retained > 0 && ` · ${formatBs(p.retained)} retenidos`}
      </p>
    </div>
  );
}

/** Net income per period: played bookings (green) + kept deposits (orange). */
export function IncomeChart({ points }: { points: IncomePoint[] }) {
  return (
    <div className="h-64 w-full lg:h-72" role="img" aria-label="Gráfico de ingresos por periodo">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={points} margin={{ top: 8, right: 4, bottom: 0, left: 0 }} barCategoryGap="24%">
          <CartesianGrid vertical={false} stroke="#e5e7eb" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#6b7280" }} interval="preserveStartEnd" />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={56}
            tick={{ fontSize: 11, fill: "#6b7280" }}
            tickFormatter={(v: number) => formatBsShort(v)}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(18,58,36,0.06)" }} />
          <Bar dataKey="played" stackId="a" fill={GREEN} name="Reservas jugadas" />
          <Bar dataKey="retained" stackId="a" fill={ORANGE} name="Adelantos retenidos" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function IncomeLegend() {
  return (
    <div className="flex flex-wrap items-center gap-3 text-xs text-ink-700">
      <span className="flex items-center gap-1.5">
        <span className="size-2.5 rounded-sm" style={{ background: GREEN }} aria-hidden /> Reservas jugadas
      </span>
      <span className="flex items-center gap-1.5">
        <span className="size-2.5 rounded-sm" style={{ background: ORANGE }} aria-hidden /> Adelantos retenidos
      </span>
    </div>
  );
}
