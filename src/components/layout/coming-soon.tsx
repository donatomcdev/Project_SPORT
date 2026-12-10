import { Hammer } from "lucide-react";

/** Placeholder for sections built in later phases of docs/PLAN.md. */
export function ComingSoon({ title, phase, children }: { title: string; phase: number; children?: React.ReactNode }) {
  return (
    <section className="mx-4 my-6 flex flex-col items-center gap-3 rounded-2xl bg-white px-6 py-10 text-center shadow-card">
      <span className="flex size-12 items-center justify-center rounded-full bg-fire-soft text-fire-orange">
        <Hammer className="size-6" aria-hidden />
      </span>
      <h2 className="text-base font-semibold text-ink-900">{title}</h2>
      <p className="max-w-xs text-sm text-ink-500">
        {children ?? `Esta sección se construye en la Fase ${phase}.`}
      </p>
    </section>
  );
}
