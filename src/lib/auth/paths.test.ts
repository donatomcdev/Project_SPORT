import { describe, expect, it } from "vitest";

import { homeForRole, matchesPrefix, safeNextPath } from "./paths";

describe("safeNextPath", () => {
  it("keeps internal paths", () => {
    expect(safeNextPath("/mis-reservas")).toBe("/mis-reservas");
    expect(safeNextPath("/reservar?dia=2026-12-11")).toBe("/reservar?dia=2026-12-11");
  });

  it("rejects external or protocol-relative URLs", () => {
    expect(safeNextPath("https://evil.com")).toBeNull();
    expect(safeNextPath("//evil.com")).toBeNull();
    expect(safeNextPath("/\\evil.com")).toBeNull();
    expect(safeNextPath(null)).toBeNull();
  });
});

describe("route helpers", () => {
  it("matches whole segments only", () => {
    expect(matchesPrefix("/perfil/completar", "/perfil")).toBe(true);
    expect(matchesPrefix("/perfiles", "/perfil")).toBe(false);
  });

  it("sends staff to the agenda and customers to booking", () => {
    expect(homeForRole("admin")).toBe("/admin");
    expect(homeForRole("employee")).toBe("/admin");
    expect(homeForRole("customer")).toBe("/reservar");
  });
});
