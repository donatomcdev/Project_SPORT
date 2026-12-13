"use client";

import { Button } from "@/components/ui/button";
import { setCustomerBlockedAction, setEmployeeAction } from "@/lib/actions/admin";

import { ActionDialog } from "./action-dialog";

/** Block / unblock a customer (RF-14, RN-14). Unblocking resets the no-show count. */
export function BlockButton({ userId, name, blocked }: { userId: string; name: string; blocked: boolean }) {
  return (
    <ActionDialog
      trigger={(open) => (
        <Button variant={blocked ? "dark" : "outline"} className="h-11 rounded-full px-4 text-sm font-semibold" onClick={open}>
          {blocked ? "Desbloquear" : "Bloquear"}
        </Button>
      )}
      title={blocked ? `¿Desbloquear a ${name}?` : `¿Bloquear a ${name}?`}
      description={
        blocked
          ? "Podrá volver a reservar y su contador de faltas vuelve a cero."
          : "No podrá hacer reservas online hasta que lo desbloquees."
      }
      confirmLabel={blocked ? "Sí, desbloquear" : "Sí, bloquear"}
      success={blocked ? "Cliente desbloqueado." : "Cliente bloqueado."}
      destructive={!blocked}
      run={() => setCustomerBlockedAction(userId, !blocked)}
    />
  );
}

/** Give or remove the employee role (admin only, RF-14). */
export function EmployeeRoleButton({
  userId,
  name,
  employee,
  compact,
}: {
  userId: string;
  name: string;
  employee: boolean;
  compact?: boolean;
}) {
  return (
    <ActionDialog
      trigger={(open) =>
        compact ? (
          <Button variant="outline" className="h-11 rounded-full px-4 text-sm font-semibold" onClick={open}>
            Quitar
          </Button>
        ) : (
          <Button size="xl" className="w-full bg-green-600 text-white hover:bg-green-700" onClick={open}>
            Dar rol de empleado
          </Button>
        )
      }
      title={employee ? `¿Quitar el rol a ${name}?` : `¿Hacer empleado a ${name}?`}
      description={
        employee
          ? "Volverá a ser cliente y ya no podrá entrar al panel."
          : "Podrá usar la agenda, reservas manuales, comprobantes, clientes, configuración y reportes."
      }
      confirmLabel={employee ? "Sí, quitar rol" : "Sí, dar rol"}
      success={employee ? "Rol de empleado quitado." : "Ahora es empleado."}
      destructive={employee}
      run={() => setEmployeeAction(userId, !employee)}
    />
  );
}
