import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import {
  ADMIN_PREFIX,
  AUTH_PAGES,
  COMPLETE_PROFILE_PATH,
  CUSTOMER_PREFIXES,
  homeForRole,
  isStaffRole,
  matchesPrefix,
  safeNextPath,
} from "@/lib/auth/paths";
import type { Database } from "@/types/database";

/**
 * Runs on every request from src/proxy.ts:
 *  1. Refreshes the Supabase session cookie.
 *  2. Protects routes (first line of defense; pages check again on the server):
 *     - (cliente) routes and /admin/** need a session → /login?next=…
 *     - /admin/** needs the admin or employee role → /
 *     - customers without a phone are sent to /perfil/completar (RN-18)
 *     - signed-in users visiting /login or /registro go to their home
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          // Prevent CDNs from caching responses that carry a session cookie.
          Object.entries(headers).forEach(([key, value]) =>
            response.headers.set(key, value),
          );
        },
      },
    },
  );

  // Do not run code between createServerClient and getClaims():
  // getClaims() validates the JWT and refreshes the session if needed.
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub ?? null;

  const { pathname, search } = request.nextUrl;
  const isAdminRoute = matchesPrefix(pathname, ADMIN_PREFIX);
  const isCustomerRoute = CUSTOMER_PREFIXES.some((p) => matchesPrefix(pathname, p));
  const isAuthPage = AUTH_PAGES.some((p) => matchesPrefix(pathname, p));

  if (!isAdminRoute && !isCustomerRoute && !isAuthPage) {
    return { response, supabase, userId };
  }

  // Copies refreshed auth cookies onto a redirect so the session is not lost.
  const redirectTo = (path: string) => {
    const url = new URL(path, request.url);
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return { response: redirect, supabase, userId };
  };

  if (!userId) {
    if (isAuthPage) return { response, supabase, userId };
    return redirectTo(`/login?next=${encodeURIComponent(pathname + search)}`);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, phone")
    .eq("id", userId)
    .maybeSingle();
  const role = profile?.role ?? null;

  if (isAuthPage) {
    const next = safeNextPath(request.nextUrl.searchParams.get("next"));
    return redirectTo(next ?? homeForRole(role));
  }

  if (isAdminRoute && !isStaffRole(role)) {
    return redirectTo("/");
  }

  if (
    isCustomerRoute &&
    !isStaffRole(role) &&
    !profile?.phone &&
    !matchesPrefix(pathname, COMPLETE_PROFILE_PATH)
  ) {
    return redirectTo(
      `${COMPLETE_PROFILE_PATH}?next=${encodeURIComponent(pathname + search)}`,
    );
  }

  return { response, supabase, userId };
}
