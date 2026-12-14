"use client";

import { CalendarDays, FileDown, FileSpreadsheet, Loader2 } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { exportExcel, exportPdf, type ExportDoc } from "@/lib/reports/export";
import { GROUP_LABELS, type ReportGroup, type ReportRange } from "@/lib/reports/range";
import { cn } from "@/lib/utils";

const GROUPS: ReportGroup[] = ["day", "week", "month"];

/**
 * Report filters (date range, grouping) kept in the URL, plus the Excel/PDF
 * buttons. Sits on the dark header on phones and on the page on desktop.
 */
export function ReportToolbar({
  range,
  group,
  showGroup,
  exportDoc,
}: {
  range: ReportRange;
  group: ReportGroup;
  showGroup: boolean;
  exportDoc: ExportDoc | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startNav] = useTransition();
  const [exporting, setExporting] = useState<"xlsx" | "pdf" | null>(null);

  function update(next: Record<string, string>) {
    const q = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) q.set(k, v);
    startNav(() => router.replace(`${pathname}?${q.toString()}`, { scroll: false }));
  }

  async function run(kind: "xlsx" | "pdf") {
    if (!exportDoc) return;
    setExporting(kind);
    try {
      await (kind === "xlsx" ? exportExcel(exportDoc) : exportPdf(exportDoc));
    } catch {
      toast.error("No pudimos generar el archivo. Inténtalo de nuevo.");
    } finally {
      setExporting(null);
    }
  }

  const dateField =
    "h-11 min-w-0 flex-1 rounded-xl border-0 bg-pitch-800 px-3 text-sm font-semibold text-white [color-scheme:dark] lg:border lg:border-ink-200 lg:bg-white lg:text-ink-900 lg:[color-scheme:light]";

  return (
    <div className={cn("flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center", pending && "opacity-70")}>
      <div className="flex items-center gap-2 lg:w-auto">
        <CalendarDays className="hidden size-5 shrink-0 text-ink-500 lg:block" aria-hidden />
        <label className="sr-only" htmlFor="report-from">Desde</label>
        <input
          id="report-from"
          type="date"
          value={range.from}
          max={range.to}
          onChange={(e) => e.target.value && update({ desde: e.target.value })}
          className={dateField}
        />
        <span className="text-sm text-green-100 lg:text-ink-500">a</span>
        <label className="sr-only" htmlFor="report-to">Hasta</label>
        <input
          id="report-to"
          type="date"
          value={range.to}
          min={range.from}
          onChange={(e) => e.target.value && update({ hasta: e.target.value })}
          className={dateField}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {showGroup && (
          <div role="radiogroup" aria-label="Agrupar por" className="flex basis-full gap-1 rounded-full bg-pitch-800 p-1 lg:basis-auto lg:bg-white lg:shadow-card">
            {GROUPS.map((g) => (
              <button
                key={g}
                type="button"
                role="radio"
                aria-checked={group === g}
                onClick={() => update({ g })}
                className={cn(
                  "h-9 flex-1 rounded-full px-4 text-sm font-semibold transition-colors lg:flex-none",
                  group === g ? "bg-white text-ink-900 lg:bg-pitch-900 lg:text-white" : "text-green-100 lg:text-ink-700",
                )}
              >
                {GROUP_LABELS[g]}
              </button>
            ))}
          </div>
        )}
        <div className="flex flex-1 gap-2 lg:flex-none">
          <button
            type="button"
            onClick={() => run("xlsx")}
            disabled={!exportDoc || exporting !== null}
            className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-white px-3 text-sm font-semibold text-state-confirmed shadow-card disabled:opacity-60"
          >
            {exporting === "xlsx" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <FileSpreadsheet className="size-4" aria-hidden />}
            Excel
          </button>
          <button
            type="button"
            onClick={() => run("pdf")}
            disabled={!exportDoc || exporting !== null}
            className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-white px-3 text-sm font-semibold text-brand-red shadow-card disabled:opacity-60"
          >
            {exporting === "pdf" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <FileDown className="size-4" aria-hidden />}
            PDF
          </button>
        </div>
      </div>
    </div>
  );
}
