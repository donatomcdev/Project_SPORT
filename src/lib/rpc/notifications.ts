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
