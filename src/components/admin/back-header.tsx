import { ChevronLeft } from "lucide-react";
import Link from "next/link";

/** White header with a back button, for staff detail pages (A2). */
export function BackHeader({ href, title, children }: { href: string; title: string; children?: React.ReactNode }) {
  return (
    <header className="flex items-center gap-3 bg-white px-4 py-3 lg:bg-transparent lg:px-8 lg:pt-8">
      <Link href={href} aria-label="Volver" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-ink-100 lg:bg-white lg:shadow-card">
        <ChevronLeft className="size-5" aria-hidden />
      </Link>
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="truncate font-display text-[24px] leading-none text-ink-900">{title}</h1>
        {children}
      </div>
    </header>
  );
}
