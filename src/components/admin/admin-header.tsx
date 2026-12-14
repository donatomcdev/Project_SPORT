import { Logo } from "@/components/brand/logo";
import { NotificationBell } from "@/components/notifications/notification-bell";

/** Staff page header with an optional row below (tabs, search): dark on phones. */
export function AdminPageHeader({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 rounded-b-[28px] bg-pitch-900 px-4 pt-5 pb-5 text-white lg:rounded-none lg:bg-transparent lg:px-8 lg:pt-8 lg:pb-2 lg:text-pitch-900">
      <div className="flex items-center gap-3">
        <span className="lg:hidden">
          <Logo width={32} />
        </span>
        <div className="flex flex-1 flex-col gap-0.5">
          <h1 className="font-display text-[32px] leading-none">{title}</h1>
          <p className="text-xs leading-[1.4] text-green-100 lg:text-sm lg:text-ink-500">{subtitle ?? "Panel del personal"}</p>
        </div>
        <NotificationBell className="lg:hidden" />
      </div>
      {children}
    </header>
  );
}
