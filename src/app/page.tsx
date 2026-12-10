import { CalendarCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatBs } from "@/lib/money";

// Temporary home page (Phase 0). The real one is built in Phase 2.
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-6 px-4 py-12 text-center">
      <div className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
        <CalendarCheck className="size-8" aria-hidden />
      </div>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          Reservas de la cancha de futsal
        </h1>
        <p className="text-muted-foreground">
          El proyecto está listo. Pronto podrás ver la disponibilidad y reservar
          desde tu celular.
        </p>
        <p className="text-sm text-muted-foreground">
          Ejemplo de monto: {formatBs(1250)}
        </p>
      </div>
      <Button size="lg" className="h-11 w-full" disabled>
        Reservar (próximamente)
      </Button>
    </main>
  );
}
