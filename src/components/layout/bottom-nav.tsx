"use client";

import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

export type NavLink = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Also active on these prefixes (e.g. /admin/mas covers settings pages). */
  alsoActiveOn?: string[];
  exact?: boolean;
  badge?: number;
};

export function isNavActive(pathname: string, link: NavLink): boolean {
  const matches = (prefix: string) =>
    pathname === prefix || pathname.startsWith(`${prefix}/`);
  if (link.exact) return pathname === link.href;
  return matches(link.href) || (link.alsoActiveOn ?? []).some(matches);
}

/** Mobile bottom bar (Figma · NavItem): pill indicator + label, 56 px items. */
export function BottomNav({ links, label }: { links: NavLink[]; label: string }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label={label}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-200 bg-white px-3 pt-1.5 pb-[max(10px,env(safe-area-inset-bottom))] lg:hidden"
    >
      <ul className="mx-auto flex max-w-md">
        {links.map((link) => {
          const active = isNavActive(pathname, link);
          const Icon = link.icon;
          return (
            <li key={link.href} className="flex-1">
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                className="flex h-14 flex-col items-center justify-center gap-1"
              >
                <span
                  className={cn(
                    "relative rounded-full px-4 py-1 transition-colors",
                    active && "bg-green-100",
                  )}
                >
                  <Icon
                    className={cn("size-[22px]", active ? "text-green-700" : "text-ink-500")}
                    aria-hidden
                  />
                  {link.badge ? (
                    <span className="absolute -top-1 right-1.5 flex min-w-5 items-center justify-center rounded-full border-2 border-white bg-state-review px-1 text-[11px] leading-4 font-semibold text-white">
                      {link.badge}
                    </span>
                  ) : null}
                </span>
                <span
                  className={cn(
                    "text-xs leading-[1.4]",
                    active ? "font-semibold text-green-700" : "text-ink-500",
                  )}
                >
                  {link.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
