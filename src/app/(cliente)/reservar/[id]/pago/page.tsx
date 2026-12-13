import type { Metadata } from "next";
import Link from "next/link";

import { ComingSoon } from "@/components/layout/coming-soon";
import { PageHeader } from "@/components/layout/page-header";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Pagar adelanto" };

/** C2 · Pago del adelanto: QR, countdown and receipt upload arrive in Phase 3. */
export default function PaymentPage() {
  return (
    <>
      <PageHeader title="Pagar adelanto" subtitle="Tu horario quedó reservado." />
      <ComingSoon title="Pago con QR y comprobante" phase={3}>
        Tu reserva ya está registrada como pendiente de pago. La pantalla para pagar con QR y subir
        el comprobante se construye en la Fase 3.
      </ComingSoon>
      <div className="px-4">
        <Link href="/mis-reservas" className={buttonVariants({ variant: "outline", size: "xl", className: "w-full" })}>
          Ver mis reservas
        </Link>
      </div>
    </>
  );
}
