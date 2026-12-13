const bobFormatter = new Intl.NumberFormat("es-BO", {
  style: "currency",
  currency: "BOB",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formats an amount in bolivianos: 1250 → "Bs 1.250,00".
 * The space after "Bs" is a non-breaking space (U+00A0) so the amount never
 * wraps; it is normalized so server and browser render exactly the same text.
 */
export function formatBs(amount: number | string | null | undefined): string {
  const value = typeof amount === "string" ? Number(amount) : (amount ?? 0);
  return bobFormatter
    .format(Number.isFinite(value) ? value : 0)
    .replace(/\s/g, "\u00A0");
}

const bobShortFormatter = new Intl.NumberFormat("es-BO", {
  style: "currency",
  currency: "BOB",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** Short form for rates and tiles, without zero decimals: 80 → "Bs 80", 37.5 → "Bs 37,5". */
export function formatBsShort(amount: number | string | null | undefined): string {
  const value = typeof amount === "string" ? Number(amount) : (amount ?? 0);
  return bobShortFormatter
    .format(Number.isFinite(value) ? value : 0)
    .replace(/\s/g, " ");
}
