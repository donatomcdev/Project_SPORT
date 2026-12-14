import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AdminPageHeader } from "@/components/admin/admin-header";
import { ReceiptPreview } from "@/components/admin/receipt-preview";
import { ReceiptReviewButtons } from "@/components/admin/receipt-review";
import { Avatar } from "@/components/profile/avatar";
import { requireStaff } from "@/lib/auth/session";
import { getReceipts } from "@/lib/data/admin";
import { formatLaPaz, formatTimeLaPaz } from "@/lib/dates";
import { formatBs } from "@/lib/money";
import { cn } from "@/lib/utils";
import { LiveRefresh } from "@/components/live/live-refresh";

export const metadata: Metadata = { title: "Comprobantes" };

/** A3 · receipts inbox (RF-13). */
export default function ReceiptsPage({ searchParams }: PageProps<"/admin/comprobantes">) {
  return (
    <>
      <LiveRefresh />
      <Suspense fallback={<div className="m-4 h-96 animate-pulse rounded-2xl bg-white" />}>
        <Receipts searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function ago(iso: string | null, nowMs: number): string {
  if (!iso) return "";
  const min = Math.max(0, Math.round((nowMs - Date.parse(iso)) / 60_000));
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  return h < 24 ? `hace ${h} h` : formatLaPaz(iso, "d MMM");
}

async function Receipts({ searchParams }: Pick<PageProps<"/admin/comprobantes">, "searchParams">) {
  await requireStaff();
  const { tab } = await searchParams;
  const reviewed = tab === "revisados";
  const [pending, items] = await Promise.all([
    getReceipts(false),
    reviewed ? getReceipts(true) : Promise.resolve(null),
  ]);
  const list = items ?? pending;
  const nowMs = new Date().getTime();

  return (
    <>
      <AdminPageHeader title="Comprobantes" subtitle="Revisa los pagos de adelanto">
        <nav className="flex gap-1 rounded-full bg-pitch-800 p-1 lg:max-w-sm lg:bg-white lg:shadow-card" aria-label="Pestañas">
          <Tab href="/admin/comprobantes" active={!reviewed}>Por revisar · {pending.length}</Tab>
          <Tab href="/admin/comprobantes?tab=revisados" active={reviewed}>Revisados</Tab>
        </nav>
      </AdminPageHeader>

      <div className="grid gap-3 px-4 pt-4 lg:grid-cols-2 lg:px-8 xl:grid-cols-3">
        {list.length === 0 && (
          <p className="rounded-2xl bg-white px-4 py-8 text-center text-sm text-ink-500 shadow-card lg:col-span-full">
            {reviewed ? "Todavía no hay comprobantes revisados." : "No hay comprobantes por revisar. ¡Todo al día!"}
          </p>
        )}
        {list.map((r) => (
          <article key={r.id} className="flex flex-col gap-3.5 rounded-2xl bg-white p-4 shadow-card">
            <div className="flex items-center gap-3">
              <Avatar url={r.avatarUrl} name={r.name} className="size-11 bg-blue-100 text-sm font-semibold text-state-review-ink" />
              <Link href={`/admin/reservas/${r.id}`} className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[15px] font-semibold text-ink-900">{r.name}</span>
                <span className="text-xs text-ink-500 capitalize">
                  {formatLaPaz(r.startsAt, "EEE d")} · {formatTimeLaPaz(r.startsAt)} – {formatTimeLaPaz(r.endsAt)}
                </span>
              </Link>
              <div className="flex flex-col items-end">
                <span className="font-display text-lg leading-none text-state-review-ink normal-case">{formatBs(r.depositAmount)}</span>
                <span className="text-xs text-ink-500">
                  {reviewed ? (r.review === "approved" ? "Aprobado" : "Rechazado") : ago(r.uploadedAt, nowMs)}
                </span>
              </div>
            </div>
            <ReceiptPreview url={r.receiptUrl} isPdf={r.receiptIsPdf} />
            {!reviewed && <ReceiptReviewButtons bookingId={r.id} deposit={r.depositAmount} />}
          </article>
        ))}
      </div>
    </>
  );
}

function Tab({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-11 flex-1 items-center justify-center rounded-full text-sm font-semibold",
        active ? "bg-white text-ink-900 lg:bg-pitch-900 lg:text-white" : "text-white lg:text-ink-700",
      )}
    >
      {children}
    </Link>
  );
}
