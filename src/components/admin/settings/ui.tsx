"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import type { RpcResult } from "@/lib/rpc/bookings";
import { cn } from "@/lib/utils";

/** Half-hour times "00:00" … "23:30" for selects. */
export const HALF_HOURS = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);

export const WEEKDAYS_MON_FIRST = [
  [1, "Lunes", "Lu"],
  [2, "Martes", "Ma"],
  [3, "Miércoles", "Mi"],
  [4, "Jueves", "Ju"],
  [5, "Viernes", "Vi"],
  [6, "Sábado", "Sá"],
  [0, "Domingo", "Do"],
] as const;

export const FIELD = "h-12 w-full rounded-xl border-[1.5px] border-ink-200 bg-white px-3 text-base text-ink-900 outline-none focus-visible:border-green-700 disabled:opacity-50";

export function SettingsCard({
  title,
  subtitle,
  action,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-card", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-[22px] leading-none text-ink-900">{title}</h2>
          {subtitle && <p className="text-xs leading-[1.4] text-ink-500">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      <span className="text-sm font-semibold text-ink-900">{label}</span>
      {children}
      {hint && <span className="text-xs text-ink-500">{hint}</span>}
    </label>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="flex h-11 w-14 shrink-0 items-center justify-center"
    >
      <span className={cn("flex h-7 w-12 items-center rounded-full p-0.5 transition-colors", checked ? "bg-green-600" : "bg-ink-300")}>
        <span className={cn("size-6 rounded-full bg-white shadow transition-transform", checked && "translate-x-5")} />
      </span>
    </button>
  );
}

export function TimeSelect({ value, onChange, label, options = HALF_HOURS }: { value: string; onChange: (v: string) => void; label: string; options?: readonly string[] }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className={cn(FIELD, "appearance-none px-1 text-center font-semibold")}>
      {options.map((t) => (
        <option key={t} value={t}>{t}</option>
      ))}
    </select>
  );
}

/** Runs a server action, shows its Spanish error or a success toast, then refreshes. */
export function useSave() {
  const router = useRouter();
  const [busy, start] = useTransition();
  function save<T>(run: () => Promise<RpcResult<T>>, success: string | ((data: T) => string), after?: (data: T) => void) {
    start(async () => {
      const result = await run();
      if (result.error !== null) {
        toast.error(result.error);
        return;
      }
      toast.success(typeof success === "function" ? success(result.data) : success);
      after?.(result.data);
      router.refresh();
    });
  }
  return { busy, save };
}

export function SaveButton({ busy, children, onClick, className }: { busy: boolean; children: React.ReactNode; onClick: () => void; className?: string }) {
  return (
    <Button size="xl" className={cn("w-full bg-green-700 text-white hover:bg-green-800", className)} disabled={busy} onClick={onClick}>
      {busy && <Loader2 className="animate-spin" aria-hidden />}
      {children}
    </Button>
  );
}
