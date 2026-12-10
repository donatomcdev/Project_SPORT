import { cn } from "@/lib/utils";

/**
 * Dark pitch header with rounded bottom corners and a display title
 * (Figma C4 · Perfil, A1 · Agenda celular).
 */
export function PageHeader({
  title,
  subtitle,
  actions,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "flex flex-col gap-4 rounded-b-[28px] bg-pitch-900 px-4 pt-5 pb-6 text-white",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h1 className="font-display text-[32px] leading-none">{title}</h1>
          {subtitle && <p className="text-xs leading-[1.4] text-green-100">{subtitle}</p>}
        </div>
        {actions}
      </div>
      {children}
    </header>
  );
}
