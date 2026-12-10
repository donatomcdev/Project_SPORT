/** Route rules shared by the proxy, pages and Server Actions. */

export const CUSTOMER_PREFIXES = ["/reservar", "/mis-reservas", "/perfil"];
export const ADMIN_PREFIX = "/admin";
export const AUTH_PAGES = ["/login", "/registro"];
export const COMPLETE_PROFILE_PATH = "/perfil/completar";

export type Role = "admin" | "employee" | "customer";

export function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function isStaffRole(role: Role | null | undefined): boolean {
  return role === "admin" || role === "employee";
}

/** Where to land after logging in when there is no `next` param. */
export function homeForRole(role: Role | null | undefined): string {
  return isStaffRole(role) ? "/admin" : "/reservar";
}

/**
 * Accepts only internal paths ("/mis-reservas"), never "//evil.com" or
 * "https://…", so `?next=` cannot be used for open redirects.
 */
export function safeNextPath(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return null;
  }
  return next;
}
