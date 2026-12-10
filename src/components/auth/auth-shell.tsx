import { ChevronLeft } from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

type AuthShellProps = {
  title: string;
  subtitle: string;
  /** Where the round back button goes. Hidden when omitted. */
  backHref?: string;
  /** Centered header with a bigger logo (C5 · Completar perfil). */
  centered?: boolean;
  children: React.ReactNode;
};

/**
 * Dark pitch header + white rounded sheet, shared by Login, Registro,
 * Completar perfil and password screens (Figma 12:46, 12:121, 23:629).
 */
export function AuthShell({ title, subtitle, backHref, centered, children }: AuthShellProps) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-pitch-900">
      <header
        className={cn(
          "relative mx-auto flex w-full max-w-md flex-col overflow-hidden px-6",
          centered ? "items-center gap-4 py-7 text-center" : "gap-[18px] pt-4 pb-7",
        )}
      >
        {!centered && (
          // eslint-disable-next-line @next/next/no-img-element -- decorative SVG
          <img
            src="/brand/auth-lines.svg"
            alt=""
            width={360}
            height={260}
            className="pointer-events-none absolute top-0 right-0 h-[260px] w-[360px]"
          />
        )}
        {centered ? (
          <Logo width={66} priority />
        ) : (
          <div className="relative flex items-center justify-between">
            {backHref ? (
              <Link
                href={backHref}
                aria-label="Volver"
                className="flex size-11 items-center justify-center rounded-full bg-pitch-800 text-white transition-colors hover:bg-pitch-950"
              >
                <ChevronLeft className="size-6" aria-hidden />
              </Link>
            ) : (
              <span className="size-11" aria-hidden />
            )}
            <Link href="/" aria-label="Ir al inicio">
              <Logo width={42} priority />
            </Link>
            <span className="size-11" aria-hidden />
          </div>
        )}
        <div className={cn("relative flex flex-col gap-1.5", centered && "items-center")}>
          <h1 className="font-display text-[32px] leading-none text-white">{title}</h1>
          <p className={cn("text-sm leading-[1.45] text-green-100", centered && "max-w-[300px]")}>
            {subtitle}
          </p>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 rounded-t-[28px] bg-white px-4 pt-6 pb-8 sm:mb-10 sm:flex-none sm:rounded-b-[28px]">
        {children}
      </main>
    </div>
  );
}

/** "— o con tu correo —" divider. */
export function AuthDivider({ label = "o con tu correo" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3" role="separator">
      <span className="h-px flex-1 bg-ink-200" />
      <span className="text-xs text-ink-500">{label}</span>
      <span className="h-px flex-1 bg-ink-200" />
    </div>
  );
}
