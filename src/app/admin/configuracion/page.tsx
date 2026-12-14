import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AdminPageHeader } from "@/components/admin/admin-header";
import { BlocksEditor } from "@/components/admin/settings/blocks-editor";
import { CourtEditor } from "@/components/admin/settings/court-editor";
import { HoursEditor } from "@/components/admin/settings/hours-editor";
import { ParamsEditor } from "@/components/admin/settings/params-editor";
import { RatesEditor } from "@/components/admin/settings/rates-editor";
import { RecurringEditor } from "@/components/admin/settings/recurring-editor";
import { requireStaff } from "@/lib/auth/session";
import { getCourtInfo } from "@/lib/data/court";
import {
  getAdminSettings,
  getAllPromotions,
  getRecurringBookings,
  getUpcomingBlocks,
} from "@/lib/data/settings-admin";
import { toDateKeyLaPaz } from "@/lib/dates";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Configuración" };

const TABS = [
  ["horarios", "Horarios"],
  ["bloqueos", "Bloqueos"],
  ["tarifas", "Tarifas y promos"],
  ["fijas", "Reservas fijas"],
  ["cancha", "Cancha"],
  ["parametros", "Parámetros"],
] as const;
type Tab = (typeof TABS)[number][0];

/** A6 · Configuración (RF-15): one independent form per tab. */
export default function SettingsPage({ searchParams }: PageProps<"/admin/configuracion">) {
  return (
    <Suspense fallback={<div className="m-4 h-96 animate-pulse rounded-2xl bg-white" />}>
      <Settings searchParams={searchParams} />
    </Suspense>
  );
}

async function Settings({ searchParams }: Pick<PageProps<"/admin/configuracion">, "searchParams">) {
  await requireStaff();
  const { tab: raw } = await searchParams;
  const tab: Tab = TABS.some(([t]) => t === raw) ? (raw as Tab) : "horarios";
  const today = toDateKeyLaPaz(new Date());

  return (
    <>
      <AdminPageHeader title="Configuración" subtitle="Los cambios se aplican a las reservas nuevas">
        <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0" aria-label="Secciones">
          {TABS.map(([t, label]) => (
            <Link
              key={t}
              href={`/admin/configuracion?tab=${t}`}
              aria-current={tab === t ? "page" : undefined}
              className={cn(
                "flex h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold",
                tab === t ? "bg-white text-ink-900 lg:bg-pitch-900 lg:text-white" : "bg-pitch-800 text-white lg:bg-white lg:text-ink-700 lg:shadow-card",
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
      </AdminPageHeader>
      <div className="flex flex-col gap-3 px-4 pt-4 lg:max-w-2xl lg:px-8">
        <TabContent tab={tab} today={today} />
      </div>
    </>
  );
}

async function TabContent({ tab, today }: { tab: Tab; today: string }) {
  switch (tab) {
    case "horarios": {
      const court = await getCourtInfo();
      return <HoursEditor key={JSON.stringify(court.openingHours)} hours={court.openingHours} />;
    }
    case "bloqueos":
      return <BlocksEditor blocks={await getUpcomingBlocks()} today={today} />;
    case "tarifas": {
      const [s, promotions] = await Promise.all([getAdminSettings(), getAllPromotions()]);
      return <RatesEditor rates={{ dayRate: s.dayRate, nightRate: s.nightRate, nightStartsAt: s.nightStartsAt }} promotions={promotions} today={today} />;
    }
    case "fijas":
      return <RecurringEditor items={await getRecurringBookings()} today={today} />;
    case "cancha":
      return <CourtEditor settings={await getAdminSettings()} />;
    case "parametros":
      return <ParamsEditor settings={await getAdminSettings()} />;
  }
}
