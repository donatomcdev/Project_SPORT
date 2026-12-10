"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { authErrorMessage } from "@/lib/auth/errors";
import { homeForRole, safeNextPath, type Role } from "@/lib/auth/paths";
import { toStoredPhone } from "@/lib/phone";
import { createClient } from "@/lib/supabase/server";
import {
  forgotPasswordSchema,
  loginSchema,
  profileSchema,
  registerSchema,
  updatePasswordSchema,
  type ForgotPasswordInput,
  type LoginInput,
  type ProfileInput,
  type RegisterInput,
  type UpdatePasswordInput,
} from "@/lib/validation/auth";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

const INVALID_DATA: ActionResult = { ok: false, error: "Revisa los datos del formulario." };

/** Public base URL for e-mail and OAuth links (works on localhost and Vercel). */
async function siteOrigin(): Promise<string> {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (host) {
    const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
    return `${proto}://${host}`;
  }
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

function callbackUrl(origin: string, next: string | null): string {
  const url = new URL("/auth/callback", origin);
  if (next) url.searchParams.set("next", next);
  return url.toString();
}

async function roleOf(userId: string): Promise<Role | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
  return data?.role ?? null;
}

export async function signInWithPassword(input: LoginInput, next?: string): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return INVALID_DATA;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { ok: false, error: authErrorMessage(error) };

  const target = safeNextPath(next) ?? homeForRole(await roleOf(data.user.id));
  revalidatePath("/", "layout");
  redirect(target);
}

export async function signUpWithEmail(input: RegisterInput, next?: string): Promise<ActionResult> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return INVALID_DATA;
  const { email, password, fullName, phone } = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // The handle_new_user trigger copies these into public.profiles.
      data: { full_name: fullName, phone: toStoredPhone(phone) },
      emailRedirectTo: callbackUrl(await siteOrigin(), safeNextPath(next)),
    },
  });
  if (error) return { ok: false, error: authErrorMessage(error) };

  // E-mail confirmation is on: there is no session until the link is opened.
  if (!data.session) {
    return {
      ok: true,
      message: `Te enviamos un correo a ${email}. Abre el enlace para activar tu cuenta.`,
    };
  }

  revalidatePath("/", "layout");
  redirect(safeNextPath(next) ?? "/reservar");
}

export async function signInWithGoogle(next?: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callbackUrl(await siteOrigin(), safeNextPath(next)) },
  });
  if (error || !data.url) {
    return { ok: false, error: error ? authErrorMessage(error) : "No pudimos conectar con Google." };
  }
  redirect(data.url);
}

export async function requestPasswordReset(input: ForgotPasswordInput): Promise<ActionResult> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) return INVALID_DATA;

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: callbackUrl(await siteOrigin(), "/perfil/contrasena"),
  });
  // Rate limits are worth showing; anything else gets the same neutral answer
  // so the form does not reveal which e-mails have an account.
  if (error && (error.status === 429 || error.code?.startsWith("over_"))) {
    return { ok: false, error: authErrorMessage(error) };
  }
  return {
    ok: true,
    message: "Si el correo tiene una cuenta, te llegará un enlace para crear una nueva contraseña.",
  };
}

export async function updatePassword(input: UpdatePasswordInput): Promise<ActionResult> {
  const parsed = updatePasswordSchema.safeParse(input);
  if (!parsed.success) return INVALID_DATA;

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { ok: false, error: authErrorMessage(error) };
  return { ok: true, message: "Tu contraseña se actualizó." };
}

export async function updateProfile(input: ProfileInput, next?: string): Promise<ActionResult> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return INVALID_DATA;

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) redirect("/login");

  // RLS (profiles_update_own) only lets users edit their own row, and the
  // protect_profile_fields trigger blocks role, blocking and no-show changes.
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName, phone: toStoredPhone(parsed.data.phone) })
    .eq("id", userId);
  if (error) return { ok: false, error: "No pudimos guardar tus datos. Inténtalo de nuevo." };

  revalidatePath("/", "layout");
  const target = safeNextPath(next);
  if (target) redirect(target);
  return { ok: true, message: "Tus datos se guardaron." };
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
