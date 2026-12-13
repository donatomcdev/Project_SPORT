"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { RpcResult } from "@/lib/rpc/bookings";

/**
 * Confirmation dialog for a staff action. `run` calls a server action; its
 * Spanish error (from the RPC) is shown as a toast.
 */
export function ActionDialog({
  trigger,
  title,
  description,
  confirmLabel,
  success,
  destructive,
  run,
  children,
  canConfirm = true,
}: {
  trigger: (open: () => void) => React.ReactNode;
  title: string;
  description?: React.ReactNode;
  confirmLabel: string;
  success: string;
  destructive?: boolean;
  run: () => Promise<RpcResult<unknown>>;
  children?: React.ReactNode;
  canConfirm?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, startTransition] = useTransition();

  function confirm() {
    startTransition(async () => {
      const result = await run();
      if (result.error !== null) {
        toast.error(result.error);
        return;
      }
      toast.success(success);
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger(() => setOpen(true))}
      <DialogContent className="max-w-[calc(100%-2rem)] gap-4 rounded-2xl p-5 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl leading-[1.05]">{title}</DialogTitle>
          {description && <DialogDescription className="text-sm text-ink-700">{description}</DialogDescription>}
        </DialogHeader>
        {children}
        <DialogFooter className="flex-col gap-2 sm:flex-col">
          <Button
            variant={destructive ? "brand" : "dark"}
            size="xl"
            className="w-full"
            disabled={busy || !canConfirm}
            onClick={confirm}
          >
            {busy && <Loader2 className="animate-spin" aria-hidden />}
            {confirmLabel}
          </Button>
          <DialogClose render={<Button variant="outline" size="xl" className="w-full" disabled={busy} />}>
            Volver
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
