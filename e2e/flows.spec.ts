import { expect, test, type Page } from "@playwright/test";

import { ACCOUNTS, apiAs, bookingIdFrom, dayKey, hasAccounts, login, pickSlot, pickSlotOn, signedIn, uploadReceipt } from "./helpers";

/**
 * Critical flows from SPEC §8. They run against the real Supabase project with
 * the fictitious @vicos.test accounts and book days far enough ahead not to
 * clash with real customers. Phone viewport only (the main target), one at a time.
 */
test.skip(!hasAccounts, "Faltan las cuentas de prueba en .env.test.local");
test.describe.configure({ mode: "serial" });
test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "Los flujos con datos reales corren solo en el celular");
});

const reserveButton = (page: Page) => page.getByRole("button", { name: "Continuar al pago" });

test("1 · reserva feliz: Bs 80 / adelanto Bs 16, comprobante y confirmación", async ({ page }) => {
  await login(page, ACCOUNTS.customer1);
  await pickSlot(page, 6, "20:00");

  const summary = page.getByLabel("Resumen de la reserva");
  await expect(summary).toContainText("1 h");
  await expect(summary.getByText(/Bs\s80,00/).first()).toBeVisible();
  await expect(summary.getByText(/Bs\s16,00/)).toBeVisible();

  await reserveButton(page).click();
  await page.waitForURL(/\/reservar\/[0-9a-f-]{36}\/pago/);
  const id = bookingIdFrom(page);

  await uploadReceipt(page);
  await expect(page.getByRole("heading", { name: "¡Reserva confirmada!" })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("button", { name: "Guardar ticket" })).toBeVisible();

  // The staff got the notification for this booking.
  const staff = await apiAs(ACCOUNTS.employee);
  const { data } = await staff.from("notifications").select("type").eq("booking_id", id);
  expect(data?.length ?? 0).toBeGreaterThan(0);
});

test("3 · carrera: dos clientes confirman el mismo horario y solo uno lo consigue", async ({ browser }) => {
  const a = await signedIn(browser, ACCOUNTS.customer1);
  const b = await signedIn(browser, ACCOUNTS.customer2);
  try {
    const day = await pickSlot(a.page, 7, "21:00");
    await pickSlotOn(b.page, day, "21:00");
    await Promise.all([reserveButton(a.page).click(), reserveButton(b.page).click()]);

    // Each page either reaches the payment step or shows the DB's conflict message (a short toast).
    const outcome = (p: Page) =>
      Promise.race([
        p.waitForURL(/\/pago$/, { timeout: 20_000 }).then(() => "won" as const),
        p
          .getByText("Ese horario ya fue reservado por otra persona", { exact: false })
          .waitFor({ timeout: 20_000 })
          .then(() => "lost" as const),
      ]);
    const results = await Promise.all([outcome(a.page), outcome(b.page)]);
    expect(results.sort()).toEqual(["lost", "won"]);
  } finally {
    await a.context.close();
    await b.context.close();
  }
});

test("4 · cancelación tardía: advierte que se retiene el adelanto", async ({ page }) => {
  await login(page, ACCOUNTS.customer1);

  // A slot less than 12 h ahead (free_cancel_hours): later today or early tomorrow.
  let booked = false;
  for (const day of [dayKey(0), dayKey(1)]) {
    await page.goto(`/reservar?dia=${day}`);
    for (const period of ["Noche", "Tarde", "Mañana"]) {
      const tab = page.getByRole("tab", { name: period });
      if (!(await tab.isEnabled())) continue;
      await tab.click();
      const slot = page.getByRole("list", { name: "Horarios" }).getByRole("button", { disabled: false }).first();
      if (await slot.count()) {
        await slot.click();
        booked = true;
        break;
      }
    }
    if (booked) break;
  }
  test.skip(!booked, "No hay horarios libres en las próximas horas");

  await reserveButton(page).click();
  await page.waitForURL(/\/pago$/);
  const id = bookingIdFrom(page);
  await uploadReceipt(page);
  await expect(page.getByRole("heading", { name: "¡Reserva confirmada!" })).toBeVisible({ timeout: 20_000 });

  const api = await apiAs(ACCOUNTS.customer1);
  const { data: row } = await api.from("bookings").select("starts_at").eq("id", id).single();
  test.skip(Date.parse(row!.starts_at) - Date.now() > 12 * 3_600_000, "El horario libre queda a más de 12 h");

  await page.goto("/mis-reservas");
  const card = page.locator("article").filter({ hasText: (await api.from("bookings").select("code").eq("id", id).single()).data!.code });
  await card.getByRole("button", { name: "Cancelar" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("se retiene el adelanto");
  await dialog.getByRole("button", { name: "Sí, cancelar reserva" }).click();

  await expect
    .poll(async () => (await api.from("bookings").select("status, deposit_retained").eq("id", id).single()).data)
    .toEqual({ status: "cancelled", deposit_retained: true });
});

test("5 · bloqueo: el cliente bloqueado no puede reservar hasta que lo desbloquean", async ({ browser }) => {
  const staffApi = await apiAs(ACCOUNTS.employee);
  const { data: profile } = await staffApi.from("profiles").select("id").eq("full_name", "E2E Cliente Dos").single();
  const staff = await signedIn(browser, ACCOUNTS.employee, `/admin/clientes/${profile!.id}`);
  const customer = await signedIn(browser, ACCOUNTS.customer2);
  try {
    await staff.page.goto(`/admin/clientes/${profile!.id}`);
    await staff.page.getByRole("button", { name: "Bloquear", exact: true }).click();
    await staff.page.getByRole("button", { name: "Sí, bloquear" }).click();
    await expect(staff.page.getByRole("button", { name: "Desbloquear", exact: true })).toBeVisible();

    await customer.page.goto("/reservar");
    await expect(customer.page.getByText("Tu cuenta está bloqueada")).toBeVisible();

    await staff.page.getByRole("button", { name: "Desbloquear", exact: true }).click();
    await staff.page.getByRole("button", { name: "Sí, desbloquear" }).click();
    await expect(staff.page.getByRole("button", { name: "Bloquear", exact: true })).toBeVisible();

    await customer.page.goto("/reservar");
    await expect(customer.page.getByText("Tu cuenta está bloqueada")).toHaveCount(0);
    await expect(customer.page.getByRole("list", { name: "Horarios" })).toBeVisible();
  } finally {
    await staff.context.close();
    await customer.context.close();
  }
});

test("6 · permisos: el empleado no ve Ingresos y report_income le da error", async ({ page }) => {
  await login(page, ACCOUNTS.employee, "/admin/reportes");
  await page.goto("/admin/reportes");
  await expect(page.getByRole("link", { name: "Reservas" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Ingresos/ })).toHaveCount(0);

  const api = await apiAs(ACCOUNTS.employee);
  const { error } = await api.rpc("report_income", { p_from: dayKey(-30), p_to: dayKey(0), p_group: "day" });
  expect(error?.message).toContain("Solo el administrador");
});

test("2 · expiración: sin comprobante, a los 10 min el horario se libera @lento", async ({ page }) => {
  test.setTimeout(14 * 60_000);
  await login(page, ACCOUNTS.customer2);
  const day = await pickSlot(page, 8, "19:00");
  await reserveButton(page).click();
  await page.waitForURL(/\/pago$/);
  const id = bookingIdFrom(page);

  // pg_cron expires pending bookings every minute after pending_expiry_minutes (10).
  const api = await apiAs(ACCOUNTS.customer2);
  await expect
    .poll(async () => (await api.from("bookings").select("status, cancel_reason").eq("id", id).single()).data, {
      timeout: 13 * 60_000,
      intervals: [30_000],
    })
    .toEqual({ status: "cancelled", cancel_reason: "expired" });

  const { data: notes } = await api.from("notifications").select("type").eq("booking_id", id);
  expect(notes?.length ?? 0).toBeGreaterThan(0);

  // The slot is free again.
  await pickSlotOn(page, day, "19:00");
});
