"use server";

import { z } from "zod";

import { requireUser } from "@/lib/auth/session";
import type { RpcResult } from "@/lib/rpc/bookings";
import { clearNotifications, markNotificationsRead } from "@/lib/rpc/notifications";
import { createClient } from "@/lib/supabase/server";

const idsSchema = z.array(z.uuid()).min(1).max(100).optional();

/** Marks notifications as read (RF-17). No ids = all of them. */
export async function markNotificationsReadAction(ids?: string[]): Promise<RpcResult<null>> {
  await requireUser();
  const parsed = idsSchema.safeParse(ids);
  if (!parsed.success) return { data: null, error: "Notificaciones inválidas." };
  const supabase = await createClient();
  return markNotificationsRead(supabase, parsed.data);
}

/** Clears the user's notification history (the bell's "Limpiar"). */
export async function clearNotificationsAction(): Promise<RpcResult<number>> {
  await requireUser();
  const supabase = await createClient();
  return clearNotifications(supabase);
}
