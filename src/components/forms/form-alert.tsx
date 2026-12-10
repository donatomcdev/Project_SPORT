import { CircleAlert, CircleCheck } from "lucide-react";

import { cn } from "@/lib/utils";

/** Inline message for a whole form (server error or success). */
export function FormAlert({ tone, children }: { tone: "error" | "success"; children: React.ReactNode }) {
  const Icon = tone === "error" ? CircleAlert : CircleCheck;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-sm leading-[1.4]",
        tone === "error" ? "bg-brand-red-soft text-brand-red-dark" : "bg-green-50 text-green-700",
      )}
    >
      <Icon className="mt-px size-[18px] shrink-0" aria-hidden />
      <p>{children}</p>
    </div>
  );
}
