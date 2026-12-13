import { LogOut } from "lucide-react";

import { signOut } from "@/lib/actions/auth";
import { requireStaff } from "@/lib/auth/session";
import { countPendingReceipts } from "@/lib/data/admin";
import { initials } from "@/lib/initials";

import { AdminBottomNav, AdminSidebarNav } from "./admin-nav";

const ROLE_LABEL = { admin: "Administrador", employee: "Empleado", customer: "Cliente" } as const;

/** Role-aware part of the sidebar (reads the session, so it streams in). */
export async function AdminSidebarContent() {
  const session = await requireStaff();
  const pendingReceipts = await countPendingReceipts();
  return (
    <>
      <nav aria-label="Panel del personal" className="flex-1">
        <AdminSidebarNav isAdmin={session.role === "admin"} pendingReceipts={pendingReceipts} />
      </nav>
      <div className="flex items-center gap-3 rounded-2xl bg-pitch-800 p-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-red text-sm font-semibold text-white">
          {initials(session.fullName, session.email)}
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-semibold text-white">{session.fullName || session.email}</span>
          <span className="text-xs text-green-100">{ROLE_LABEL[session.role]}</span>
        </div>
        <form action={signOut}>
          <button
            type="submit"
            aria-label="Cerrar sesión"
            className="flex size-11 items-center justify-center rounded-full text-green-100 hover:bg-pitch-900 hover:text-white"
          >
            <LogOut className="size-5" aria-hidden />
          </button>
        </form>
      </div>
    </>
  );
}

export function AdminSidebarFallback() {
  return (
    <>
      <nav aria-label="Panel del personal" className="flex-1">
        <AdminSidebarNav isAdmin={false} />
      </nav>
      <div className="h-[60px] animate-pulse rounded-2xl bg-pitch-800" />
    </>
  );
}

/** Phone bottom bar with the receipts counter (RF-13). */
export async function AdminBottomNavWithCount() {
  await requireStaff();
  return <AdminBottomNav pendingReceipts={await countPendingReceipts()} />;
}
