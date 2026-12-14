import { AlertTriangle, Check, History, LayoutDashboard, Lock, LogOut, Mail, Phone, User } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { Avatar } from "@/components/profile/avatar";
import { AvatarUpload } from "@/components/profile/avatar-upload";
import { ProfileCard, ProfileRow, ProfileRowButton } from "@/components/profile/profile-row";
import { signOut } from "@/lib/actions/auth";
import { isStaffRole } from "@/lib/auth/paths";
import { requireCompleteProfile, type SessionProfile } from "@/lib/auth/session";
import { formatLaPaz } from "@/lib/dates";
import { formatPhone } from "@/lib/phone";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Mi perfil" };

export default function ProfilePage() {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <Profile />
    </Suspense>
  );
}

async function getStats(userId: string) {
  const supabase = await createClient();
  const [{ data: bookings }, { data: settings }] = await Promise.all([
    supabase
      .from("bookings")
      .select("starts_at, ends_at, status, no_show")
      .eq("customer_id", userId)
      .neq("status", "cancelled"),
    supabase.from("settings").select("no_show_block_threshold").eq("id", 1).maybeSingle(),
  ]);

  const now = Date.now();
  const playedMinutes = (bookings ?? [])
    .filter((b) => b.status === "confirmed" && !b.no_show && new Date(b.ends_at).getTime() <= now)
    .reduce((sum, b) => sum + (new Date(b.ends_at).getTime() - new Date(b.starts_at).getTime()) / 60000, 0);

  return {
    bookings: bookings?.length ?? 0,
    playedHours: Math.round((playedMinutes / 60) * 10) / 10,
    threshold: settings?.no_show_block_threshold ?? 3,
  };
}

async function Profile() {
  const session = await requireCompleteProfile("/perfil");
  const stats = await getStats(session.id);

  return (
    <>
      <PageHeader title="Mi perfil" actions={<NotificationBell className="lg:hidden" />}>
        <div className="flex flex-col items-center gap-4">
          <Avatar
            url={session.avatarUrl}
            name={session.fullName}
            email={session.email}
            className="size-20 border-3 border-fire-yellow bg-brand-red font-display text-[32px] leading-none"
          />
          <AvatarUpload userId={session.id} hasPhoto={Boolean(session.avatarUrl)} />
          <div className="flex flex-col items-center gap-0.5 text-center">
            <p className="text-base leading-[1.35] font-semibold">{session.fullName || "Sin nombre"}</p>
            <p className="text-xs leading-[1.4] text-green-100">
              {session.email} · cliente desde {formatLaPaz(session.createdAt, "MMM yyyy")}
            </p>
          </div>
          <dl className="grid w-full grid-cols-3 gap-2">
            <Stat value={String(stats.bookings)} label="Reservas" />
            <Stat value={`${stats.playedHours.toLocaleString("es-BO")} h`} label="Jugadas" />
            <Stat value={`${session.noShowCount} / ${stats.threshold}`} label="Inasistencias" highlight />
          </dl>
        </div>
      </PageHeader>

      <div className="flex flex-col gap-4 px-4 pt-5 pb-6">
        <NoShowNotice session={session} threshold={stats.threshold} />

        <ProfileCard>
          <ProfileRow icon={User} label="Nombre" value={session.fullName || "Agregar nombre"} href="/perfil/editar" />
          <ProfileRow icon={Phone} label="Celular" value={formatPhone(session.phone) || "Agregar celular"} href="/perfil/editar" />
          <ProfileRow icon={Mail} label="Correo" value={session.email} />
        </ProfileCard>

        <ProfileCard>
          {isStaffRole(session.role) && (
            <ProfileRow icon={LayoutDashboard} value="Panel del personal" href="/admin" />
          )}
          {session.provider === "email" && (
            <ProfileRow icon={Lock} value="Cambiar contraseña" href="/perfil/contrasena" />
          )}
          <ProfileRow icon={History} value="Historial de reservas" href="/mis-reservas?vista=historial" />
          <form action={signOut}>
            <ProfileRowButton icon={LogOut} value="Cerrar sesión" tone="danger" />
          </form>
        </ProfileCard>
      </div>
    </>
  );
}

function Stat({ value, label, highlight }: { value: string; label: string; highlight?: boolean }) {
  return (
    <div className="flex flex-col-reverse items-center rounded-xl bg-pitch-800 py-2.5">
      <dt className="text-xs leading-[1.4] text-green-100">{label}</dt>
      <dd className={cn("font-display text-2xl leading-[1.05]", highlight ? "text-fire-yellow" : "text-white")}>
        {value}
      </dd>
    </div>
  );
}

function NoShowNotice({ session, threshold }: { session: SessionProfile; threshold: number }) {
  if (session.isBlocked) {
    return (
      <Notice tone="danger" icon={AlertTriangle}>
        Tu cuenta está bloqueada por inasistencias y no puedes reservar online. Escríbenos por WhatsApp para
        desbloquearla.
      </Notice>
    );
  }
  if (session.noShowCount > 0) {
    return (
      <Notice tone="warning" icon={AlertTriangle}>
        Tienes {session.noShowCount} {session.noShowCount === 1 ? "inasistencia" : "inasistencias"}. Con {threshold} la
        cuenta se bloquea y no puedes reservar online.
      </Notice>
    );
  }
  return (
    <Notice tone="success" icon={Check}>
      Vas perfecto. Con {threshold} inasistencias la cuenta se bloquea y no puedes reservar online.
    </Notice>
  );
}

function Notice({
  tone,
  icon: Icon,
  children,
}: {
  tone: "success" | "warning" | "danger";
  icon: typeof Check;
  children: React.ReactNode;
}) {
  return (
    <div
      role={tone === "success" ? undefined : "alert"}
      className={cn(
        "flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-xs leading-[1.4]",
        tone === "success" && "bg-green-50 text-green-700",
        tone === "warning" && "bg-fire-soft text-[#92400e]",
        tone === "danger" && "bg-brand-red-soft text-brand-red-dark",
      )}
    >
      <Icon className="size-[18px] shrink-0" aria-hidden />
      <p>{children}</p>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="animate-pulse" aria-hidden>
      <div className="h-[318px] rounded-b-[28px] bg-pitch-900" />
      <div className="flex flex-col gap-4 px-4 pt-5">
        <div className="h-12 rounded-xl bg-white" />
        <div className="h-44 rounded-2xl bg-white" />
        <div className="h-36 rounded-2xl bg-white" />
      </div>
    </div>
  );
}
