import Image from "next/image";

import { CopyButton } from "@/components/booking/copy-button";
import { SaveQrButton } from "@/components/booking/save-qr-button";
import { parseDetails } from "@/lib/court";
import type { CourtInfo } from "@/lib/data/court";
import { formatBs } from "@/lib/money";

type PaymentInfo = Pick<CourtInfo, "paymentQrUrl" | "bankDetails">;

/**
 * C2 · step 1: the payment QR (settings.payment_qr_path). Most customers pay
 * from the same phone that shows the QR, so saving it to the gallery comes
 * first, with the steps to pay it from the bank app.
 */
export function QrCard({ court, amount }: { court: PaymentInfo; amount: number }) {
  return (
    <section className="flex flex-col items-center gap-3.5 rounded-2xl bg-white px-4 pt-[18px] pb-4 shadow-card" aria-labelledby="qr-heading">
      <h2 id="qr-heading" className="w-full font-display text-2xl leading-[1.05] text-ink-900">
        1 · Paga {formatBs(amount)} con QR
      </h2>
      {court.paymentQrUrl ? (
        <>
          <Image
            src={court.paymentQrUrl}
            alt="Código QR para pagar el adelanto"
            width={615}
            height={807}
            sizes="280px"
            className="h-auto w-full max-w-[280px] rounded-xl border-[1.5px] border-ink-200"
            unoptimized
          />
          <SaveQrButton url={court.paymentQrUrl} />
          <ol className="flex w-full flex-col gap-2 rounded-xl bg-ink-100 px-3.5 py-3 text-sm leading-[1.4] text-ink-700">
            <Step n={1}>Guarda el QR en tu galería.</Step>
            <Step n={2}>
              En la app de tu banco elige <strong className="font-semibold text-ink-900">Pagar con QR</strong> y súbelo
              desde la galería.
            </Step>
            <Step n={3}>Vuelve aquí y sube la captura del pago.</Step>
          </ol>
          <p className="text-center text-xs leading-[1.4] text-ink-500">¿Pagas desde otro celular? Escanea el QR directamente.</p>
        </>
      ) : (
        <p className="rounded-xl bg-ink-100 px-4 py-6 text-center text-sm text-ink-500">
          El QR de pago todavía no está disponible. Usa la transferencia bancaria.
        </p>
      )}
    </section>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-pitch-900 text-xs font-semibold text-white">
        {n}
      </span>
      <span className="pt-0.5">{children}</span>
    </li>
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

