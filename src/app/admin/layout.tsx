import { Suspense } from "react";

import { BrandMark } from "@/components/brand/brand-mark";
import { AdminBottomNav } from "@/components/layout/admin-nav";
import {
  AdminBottomNavWithCount,
  AdminSidebarContent,
  AdminSidebarFallback,
} from "@/components/layout/admin-sidebar";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { NotificationsProvider } from "@/components/notifications/notifications-provider";

/**
 * Staff panel. Access: src/proxy.ts (first check) + requireStaff()/requireAdmin()
 * on every page (server check), as CLAUDE.md asks.
 * Desktop: dark sidebar. Phones: bottom bar with "Más".
 */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <NotificationsProvider staff>
      <div className="flex min-h-dvh flex-1">
        <aside className="sticky top-0 hidden h-dvh w-62 shrink-0 flex-col gap-6 bg-pitch-900 px-4 py-6 lg:flex">
          <div className="flex items-center justify-between gap-2 px-1">
            <BrandMark caption="Panel del personal" href="/admin" />
            <NotificationBell />
          </div>
          <Suspense fallback={<AdminSidebarFallback />}>
            <AdminSidebarContent />
          </Suspense>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col pb-24 lg:pb-10">
          {children}
        </div>
        <Suspense fallback={<AdminBottomNav />}>
          <AdminBottomNavWithCount />
        </Suspense>
      </div>
    </NotificationsProvider>
  );
}
