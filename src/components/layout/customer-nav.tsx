"use client";

import { CalendarDays, ClipboardList, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

import { BottomNav, isNavActive, type NavLink } from "./bottom-nav";

const CUSTOMER_LINKS: NavLink[] = [
  { href: "/reservar", label: "Reservar", icon: CalendarDays },
  { href: "/mis-reservas", label: "Mis reservas", icon: ClipboardList },
  { href: "/perfil", label: "Perfil", icon: User },
];

/** Customer navigation: bottom bar on phones, inline links on desktop. */
export function CustomerBottomNav() {
  return <BottomNav links={CUSTOMER_LINKS} label="Navegación principal" />;
}

export function CustomerTopLinks() {
  const pathname = usePathname();
  return (
    <ul className="flex items-center gap-1">
      {CUSTOMER_LINKS.map((link) => {
        const active = isNavActive(pathname, link);
        const Icon = link.icon;
        return (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors",
                active ? "bg-pitch-800 text-white" : "text-green-100 hover:bg-pitch-800/60",
              )}
            >
              <Icon className="size-[18px]" aria-hidden />
              {link.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
