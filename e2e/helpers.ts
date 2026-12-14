import { existsSync } from "node:fs";

import { expect, type Browser, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { TZDate } from "@date-fns/tz";
import { addDays, format } from "date-fns";

// Test accounts live in .env.test.local (git-ignored); Supabase keys in .env.local.
for (const file of [".env.local", ".env.test.local"]) if (existsSync(file)) process.loadEnvFile(file);

export const ACCOUNTS = {
  customer1: process.env.E2E_CUSTOMER1_EMAIL ?? "",
  customer2: process.env.E2E_CUSTOMER2_EMAIL ?? "",
  employee: process.env.E2E_EMPLOYEE_EMAIL ?? "",
};
const PASSWORD = process.env.E2E_PASSWORD ?? "";

export const hasAccounts = Boolean(ACCOUNTS.customer1 && PASSWORD && process.env.NEXT_PUBLIC_SUPABASE_URL);

const TZ = "America/La_Paz";

/** "yyyy-MM-dd" in La Paz, `days` from today. */
export function dayKey(days: number): string {
  return format(addDays(new TZDate(Date.now(), TZ), days), "yyyy-MM-dd");
}

/** Signs in through the login form and waits to leave /login. */
export async function login(page: Page, email: string, next = "/reservar") {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 20_000 });
}

/** A new browser context already signed in as `email`. */
export async function signedIn(browser: Browser, email: string, next?: string) {
  const context = await browser.newContext({ locale: "es-BO", timezoneId: TZ });
  const page = await context.newPage();
  await login(page, email, next);
  return { context, page };
}

/** Supabase client signed in as one of the test accounts (anon key + RLS, like the app). */
export async function apiAs(email: string): Promise<SupabaseClient> {
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  const { error } = await supabase.auth.signInWithPassword({ email, password: PASSWORD });
  if (error) throw new Error(`No se pudo iniciar sesión como ${email}: ${error.message}`);
  return supabase;
}

/**
 * Opens /reservar and picks the slot "HH:mm" on the first day, from `fromDay`
 * days ahead, where it is free (earlier runs may have taken it). Returns that day.
 */
export async function pickSlot(page: Page, fromDay: number, time: string, maxTries = 10): Promise<string> {
  for (let offset = fromDay; offset < fromDay + maxTries; offset++) {
    const day = dayKey(offset);
    await page.goto(`/reservar?dia=${day}`);
    const slot = page.getByRole("button", { name: new RegExp(`^${time},`) });
    for (const period of ["Noche", "Tarde", "Mañana"]) {
      if (await slot.isVisible()) break;
      const tab = page.getByRole("tab", { name: period });
      if (await tab.isEnabled()) await tab.click();
    }
    if (!(await slot.isVisible()) || !(await slot.isEnabled())) continue;
    await slot.click();
    await expect(page.getByLabel("Resumen de la reserva")).toBeVisible();
    return day;
  }
  throw new Error(`No hay un horario libre a las ${time} en ${maxTries} días`);
}

/** Same as pickSlot on an exact day (no searching). */
export async function pickSlotOn(page: Page, day: string, time: string) {
  await page.goto(`/reservar?dia=${day}`);
  const slot = page.getByRole("button", { name: new RegExp(`^${time},`) });
  for (const period of ["Noche", "Tarde", "Mañana"]) {
    if (await slot.isVisible()) break;
    const tab = page.getByRole("tab", { name: period });
    if (await tab.isEnabled()) await tab.click();
  }
  await expect(slot).toBeEnabled();
  await slot.click();
  await expect(page.getByLabel("Resumen de la reserva")).toBeVisible();
}

/** Uploads a tiny PNG as the payment receipt on /reservar/{id}/pago. */
export async function uploadReceipt(page: Page) {
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  );
  await page.locator('input[type="file"]').setInputFiles({ name: "comprobante.png", mimeType: "image/png", buffer: png });
  await page.getByRole("button", { name: "Enviar comprobante" }).click();
}

/** Booking id from a /reservar/{id}/pago URL. */
export function bookingIdFrom(page: Page): string {
  const id = page.url().match(/\/reservar\/([0-9a-f-]{36})\/pago/)?.[1];
  if (!id) throw new Error(`No es la página de pago: ${page.url()}`);
  return id;
}
