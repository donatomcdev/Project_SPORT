import { describe, expect, it } from "vitest";

import { waLink, whatsappMessage } from "./whatsapp";

const b = {
  name: "Víctor Cuevas",
  courtName: "Vico's Sport",
  startsAt: "2026-12-11T23:00:00Z", // 19:00 La Paz
  endsAt: "2026-12-12T00:30:00Z",
  code: "VS-4821",
  balance: 180,
};

describe("whatsapp", () => {
  it("builds wa.me links", () => {
    expect(waLink("59171234567", "Hola")).toBe("https://wa.me/59171234567?text=Hola");
    expect(waLink(null)).toBeNull();
  });

  it("writes the templates in La Paz time", () => {
    expect(whatsappMessage("reminder", b)).toBe(
      "Hola Víctor, te recordamos tu reserva en Vico's Sport el viernes 11 de diciembre de 19:00 a 20:30 (código VS-4821). ¡Te esperamos!",
    );
    expect(whatsappMessage("balance", b)).toContain("Bs 180,00");
    expect(whatsappMessage("cancelled", { ...b, reason: "lluvia" })).toContain("Motivo: lluvia.");
  });
});
