import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { homeForRole, safeNextPath } from "@/lib/auth/paths";
import { createClient } from "@/lib/supabase/server";

/**
 * Lands here after:
 *  - Google sign-in (OAuth PKCE: ?code=…)
 *  - the e-mail confirmation and password-recovery links (?code=… or ?token_hash=…&type=…)
 * Exchanges the code for a session cookie and redirects to `next`.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeNextPath(searchParams.get("next"));

  const supabase = await createClient();
  let userId: string | null = null;
  let failed = true;

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    failed = Boolean(error);
    userId = data.user?.id ?? null;
  } else if (tokenHash && type) {
    const { data, error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    failed = Boolean(error);
    userId = data.user?.id ?? null;
  }

  if (failed || !userId) {
    const url = new URL("/login", origin);
    url.searchParams.set("error", "enlace");
    return NextResponse.redirect(url);
  }

  let target = next;
  if (!target) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .maybeSingle();
    target = homeForRole(profile?.role);
  }
  // The proxy sends customers without a phone to /perfil/completar (RN-18).
  return NextResponse.redirect(new URL(target, origin));
}
