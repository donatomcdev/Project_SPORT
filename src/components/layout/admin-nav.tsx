"use client";

import {
  CalendarDays,
  ChartColumn,
  ClipboardCheck,
  Ellipsis,
  SlidersHorizontal,
  User,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useNotifications } from "@/components/notifications/notifications-provider";
import { cn } from "@/lib/utils";

import { BottomNav, isNavActive, type NavLink } from "./bottom-nav";

const AGENDA: NavLink = { href: "/admin", label: "Agenda", icon: CalendarDays, exact: true };
const RECEIPTS: NavLink = { href: "/admin/comprobantes", label: "Comprobantes", icon: ClipboardCheck };
const CUSTOMERS: NavLink = { href: "/admin/clientes", label: "Clientes", icon: Users };
const EMPLOYEES: NavLink = { href: "/admin/empleados", label: "Empleados", icon: User };
const SETTINGS: NavLink = { href: "/admin/configuracion", label: "Configuración", icon: SlidersHorizontal };
const REPORTS: NavLink = { href: "/admin/reportes", label: "Reportes", icon: ChartColumn };

/** Desktop sidebar links (A1 · Agenda escritorio). Empleados only for the admin. */
export function AdminSidebarNav({ isAdmin, pendingReceipts = 0 }: { isAdmin: boolean; pendingReceipts?: number }) {
  const pathname = usePathname();
  const live = useNotifications()?.pendingReceipts;
  const links = [AGENDA, { ...RECEIPTS, badge: live ?? pendingReceipts }, CUSTOMERS, ...(isAdmin ? [EMPLOYEES] : []), SETTINGS, REPORTS];

  return (
    <ul className="flex flex-col gap-1">
      {links.map((link) => {
        const active = isNavActive(pathname, link);
        const Icon = link.icon;
        return (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors",
                active ? "bg-pitch-800 text-white" : "text-green-100 hover:bg-pitch-800/60 hover:text-white",
              )}
            >
              <Icon className={cn("size-5", active ? "text-fire-yellow" : "text-green-100")} aria-hidden />
              <span className="flex-1">{link.label}</span>
              {link.badge ? (
                <span className="flex min-w-6 items-center justify-center rounded-full bg-state-review px-1.5 text-xs leading-6 font-semibold text-white">
                  {link.badge}
                </span>
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Phone bottom bar: Agenda · Comprobantes · Clientes · Más (SPEC §5). */
export function AdminBottomNav({ pendingReceipts = 0 }: { pendingReceipts?: number }) {
  // Live count from the notifications provider; the server count until it loads.
  const live = useNotifications()?.pendingReceipts;
  const links: NavLink[] = [
    AGENDA,
    { ...RECEIPTS, badge: live ?? pendingReceipts },
    CUSTOMERS,
    {
      href: "/admin/mas",
      label: "Más",
      icon: Ellipsis,
      alsoActiveOn: [EMPLOYEES.href, SETTINGS.href, REPORTS.href],
    },
  ];
  return <BottomNav links={links} label="Navegación del panel" />;
}

/** Items listed on /admin/mas (the "Más" tab on phones). */
export function AdminMoreLinks({ isAdmin }: { isAdmin: boolean }) {
  const links = [...(isAdmin ? [EMPLOYEES] : []), SETTINGS, REPORTS];
  return (
    <ul className="flex flex-col divide-y divide-ink-100 rounded-2xl bg-white px-4 py-1.5 shadow-card">
      {links.map((link) => {
        const Icon = link.icon;
        return (
          <li key={link.href}>
            <Link href={link.href} className="flex min-h-11 items-center gap-3 py-3">
              <span className="flex size-[34px] items-center justify-center rounded-xl bg-ink-100">
                <Icon className="size-[18px] text-ink-700" aria-hidden />
              </span>
              <span className="text-sm font-semibold text-ink-900">{link.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
