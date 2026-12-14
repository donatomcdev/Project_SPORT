import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

import { COMPLETE_PROFILE_PATH, isStaffRole, type Role } from "./paths";

export type SessionProfile = {
  id: string;
  email: string;
  /** "email" or "google". */
  provider: string;
  fullName: string;
  phone: string | null;
  /** Google photo or uploaded photo; null shows the initials. */
  avatarUrl: string | null;
  role: Role;
  noShowCount: number;
  isBlocked: boolean;
  createdAt: string;
};

/**
 * Data Access Layer: the current user and their profile, or null.
 * `cache` dedupes it within one request. Reads cookies, so callers must sit
 * behind a <Suspense> boundary (Cache Components).
 */
export const getSessionProfile = cache(async (): Promise<SessionProfile | null> => {
  const supabase = await createClient();
  // getClaims() verifies the JWT signature, unlike getSession().
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, phone, avatar_url, role, no_show_count, is_blocked, created_at")
    .eq("id", claims.sub)
    .maybeSingle();
  if (!profile) return null;

  const appMetadata = (claims.app_metadata ?? {}) as { provider?: string };

  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : "",
    provider: appMetadata.provider ?? "email",
    fullName: profile.full_name,
    phone: profile.phone,
    avatarUrl: profile.avatar_url,
    role: profile.role,
    noShowCount: profile.no_show_count,
    isBlocked: profile.is_blocked,
    createdAt: profile.created_at,
  };
});

/** Any signed-in user. Redirects to /login otherwise. */
export async function requireUser(next?: string): Promise<SessionProfile> {
  const session = await getSessionProfile();
  if (!session) {
    redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  }
  return session;
}

/** A signed-in customer with a phone (RN-18); staff pass through. */
export async function requireCompleteProfile(next?: string): Promise<SessionProfile> {
  const session = await requireUser(next);
  if (!isStaffRole(session.role) && !session.phone) {
    redirect(
      next
        ? `${COMPLETE_PROFILE_PATH}?next=${encodeURIComponent(next)}`
        : COMPLETE_PROFILE_PATH,
    );
  }
  return session;
}

/** Admin or employee. Customers are sent to the home page. */
export async function requireStaff(): Promise<SessionProfile> {
  const session = await requireUser("/admin");
  if (!isStaffRole(session.role)) redirect("/");
  return session;
}

/** Admin only. Employees are sent back to the agenda. */
export async function requireAdmin(): Promise<SessionProfile> {
  const session = await requireStaff();
  if (session.role !== "admin") redirect("/admin");
  return session;
}
