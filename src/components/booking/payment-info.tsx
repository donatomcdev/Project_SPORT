import { Download } from "lucide-react";
import Image from "next/image";

import { CopyButton } from "@/components/booking/copy-button";
import { parseDetails } from "@/lib/court";
import type { CourtInfo } from "@/lib/data/court";
import { formatBs } from "@/lib/money";

type PaymentInfo = Pick<CourtInfo, "paymentQrUrl" | "bankDetails">;

/** C2 · step 1: the payment QR (settings.payment_qr_path) with a download link. */
export function QrCard({ court, amount }: { court: PaymentInfo; amount: number }) {
  return (
    <section className="flex flex-col items-center gap-3.5 rounded-2xl bg-white px-4 pt-[18px] pb-4 shadow-card" aria-labelledby="qr-heading">
      <div className="flex w-full items-center justify-between">
        <h2 id="qr-heading" className="font-display text-2xl leading-[1.05] text-ink-900">
          1 · Escanea el QR
        </h2>
        {court.paymentQrUrl && (
          <a
            href={court.paymentQrUrl}
            download="qr-pago-vicos-sport.png"
            target="_blank"
            rel="noopener noreferrer"
            className="-mr-2 flex h-11 items-center gap-1 px-2 text-sm font-semibold text-green-700"
          >
            <Download className="size-4" aria-hidden /> Descargar
          </a>
        )}
      </div>
      {court.paymentQrUrl ? (
        <Image
          src={court.paymentQrUrl}
          alt="Código QR para pagar el adelanto"
          width={615}
          height={807}
          sizes="280px"
          className="h-auto w-full max-w-[280px] rounded-xl border-[1.5px] border-ink-200"
          unoptimized
        />
      ) : (
        <p className="rounded-xl bg-ink-100 px-4 py-6 text-center text-sm text-ink-500">
          El QR de pago todavía no está disponible. Usa la transferencia bancaria.
        </p>
      )}
      <p className="text-center text-xs leading-[1.4] text-ink-500">
        Escanea con la app de tu banco y paga {formatBs(amount)}
      </p>
    </section>
  );
}

export function BankCard({ court }: { court: PaymentInfo }) {
  const rows = parseDetails(court.bankDetails);
  if (rows.length === 0) return null;
  return (
    <section className="flex flex-col gap-2.5 rounded-2xl bg-white px-4 py-3.5 shadow-card" aria-labelledby="bank-heading">
      <h2 id="bank-heading" className="text-sm leading-[1.35] font-semibold text-ink-700">
        O transfiere a esta cuenta
      </h2>
      <dl className="flex flex-col gap-2.5">
        {rows.map((row) => {
          const copyable = /cuenta|cta/i.test(row.label);
          return (
            <div key={`${row.label}-${row.value}`} className="flex items-center gap-2 text-sm">
              <dt className="flex-1 text-ink-500">{row.label}</dt>
              <dd className="flex items-center gap-2 text-right font-semibold text-ink-900">
                {row.value}
                {copyable && <CopyButton value={row.value.replace(/\s/g, "")} label="Número de cuenta" />}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

