import { ChevronRight, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

type ProfileRowProps = {
  icon: LucideIcon;
  label?: string;
  value: string;
  href?: string;
  tone?: "default" | "danger";
};

const rowClass = "flex min-h-11 w-full items-center gap-3 py-3 text-left";

function RowContent({ icon: Icon, label, value, tone, showChevron }: ProfileRowProps & { showChevron: boolean }) {
  return (
    <>
      <span className="flex size-[34px] shrink-0 items-center justify-center rounded-xl bg-ink-100">
        <Icon className={cn("size-[18px]", tone === "danger" ? "text-brand-red" : "text-ink-700")} aria-hidden />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        {label && <span className="text-xs leading-[1.4] text-ink-500">{label}</span>}
        <span
          className={cn(
            "truncate text-sm leading-[1.35] font-semibold",
            tone === "danger" ? "text-brand-red" : "text-ink-900",
          )}
        >
          {value}
        </span>
      </span>
      {showChevron && <ChevronRight className="size-5 shrink-0 text-ink-300" aria-hidden />}
    </>
  );
}

/** List row from C4 · Perfil: icon tile, label/value and a chevron when it links. */
export function ProfileRow(props: ProfileRowProps) {
  if (props.href) {
    return (
      <Link href={props.href} className={rowClass}>
        <RowContent {...props} showChevron />
      </Link>
    );
  }
  return (
    <div className={rowClass}>
      <RowContent {...props} showChevron={false} />
    </div>
  );
}

/** Same look as a row, as a submit button (e.g. "Cerrar sesión" inside a <form>). */
export function ProfileRowButton(props: Omit<ProfileRowProps, "href">) {
  return (
    <button type="submit" className={cn(rowClass, "cursor-pointer")}>
      <RowContent {...props} showChevron />
    </button>
  );
}

export function ProfileCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col divide-y divide-ink-100 rounded-2xl bg-white px-4 py-1.5 shadow-card">
      {children}
    </div>
  );
}
