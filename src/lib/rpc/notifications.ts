import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";

import type { RpcResult } from "./bookings";

/** RPC mark_notifications_read: the given ids, or all of the user's unread ones. */
export async function markNotificationsRead(
  supabase: SupabaseClient<Database>,
  ids?: string[],
): Promise<RpcResult<null>> {
  const { error } = await supabase.rpc("mark_notifications_read", ids ? { p_ids: ids } : {});
  if (error) return { data: null, error: error.message?.trim() || "No pudimos marcar las notificaciones." };
  return { data: null, error: null };
}

/** RPC clear_notifications: deletes all of the user's notifications. */
export async function clearNotifications(supabase: SupabaseClient<Database>): Promise<RpcResult<number>> {
  const { data, error } = await supabase.rpc("clear_notifications");
  if (error) return { data: null, error: error.message?.trim() || "No pudimos limpiar el historial." };
  return { data: data ?? 0, error: null };
}
