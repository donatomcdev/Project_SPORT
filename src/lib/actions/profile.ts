"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth/session";
import type { RpcResult } from "@/lib/rpc/bookings";
import { createClient } from "@/lib/supabase/server";

const AVATAR_PREFIX = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/`;

/** Path inside the avatars bucket of a URL we created, or null (e.g. a Google photo). */
function ownAvatarPath(url: string | null, userId: string): string | null {
  if (!url?.startsWith(AVATAR_PREFIX)) return null;
  const path = url.slice(AVATAR_PREFIX.length);
  return path.startsWith(`${userId}/`) ? path : null;
}

async function setAvatar(url: string | null): Promise<RpcResult<null>> {
  const session = await requireUser("/perfil");
  const supabase = await createClient();
  const { data: prev } = await supabase.from("profiles").select("avatar_url").eq("id", session.id).single();
  const { error } = await supabase.from("profiles").update({ avatar_url: url }).eq("id", session.id);
  if (error) return { data: null, error: "No pudimos guardar la foto. Inténtalo de nuevo." };
  const old = ownAvatarPath(prev?.avatar_url ?? null, session.id);
  if (old && old !== ownAvatarPath(url, session.id)) await supabase.storage.from("avatars").remove([old]);
  revalidatePath("/", "layout");
  return { data: null, error: null };
}

/** Saves a photo the browser already uploaded to avatars/{uid}/… */
export async function updateAvatar(path: string): Promise<RpcResult<null>> {
  const session = await requireUser("/perfil");
  if (!/^[0-9a-f-]{36}\/\d+\.(jpg|png|webp)$/.test(path) || !path.startsWith(`${session.id}/`)) {
    return { data: null, error: "Archivo inválido." };
  }
  return setAvatar(`${AVATAR_PREFIX}${path}`);
}

/** Removes the photo: the profile shows the initials again. */
export async function removeAvatar(): Promise<RpcResult<null>> {
  return setAvatar(null);
}
