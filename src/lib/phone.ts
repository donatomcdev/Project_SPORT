/**
 * Bolivian mobile numbers: 8 digits starting with 6 or 7 (e.g. 7123 4567).
 * Stored in profiles.phone in international format without "+": 59171234567,
 * the same format wa.me links and settings.whatsapp_phone use.
 */

export const BO_COUNTRY_CODE = "591";

/** Keeps only the 8 local digits, dropping spaces, dashes and a +591 prefix. */
export function toLocalDigits(input: string): string {
  let digits = input.replace(/\D/g, "");
  if (digits.length > 8 && digits.startsWith(BO_COUNTRY_CODE)) {
    digits = digits.slice(BO_COUNTRY_CODE.length);
  }
  return digits;
}

export function isValidBolivianMobile(input: string): boolean {
  return /^[67]\d{7}$/.test(toLocalDigits(input));
}

/** "7123 4567" or "+591 7123 4567" → "59171234567". */
export function toStoredPhone(input: string): string {
  return `${BO_COUNTRY_CODE}${toLocalDigits(input)}`;
}

/** "59171234567" → "+591 7123 4567" (for display). */
export function formatPhone(stored: string | null | undefined): string {
  if (!stored) return "";
  const local = toLocalDigits(stored);
  if (local.length !== 8) return stored;
  return `+${BO_COUNTRY_CODE} ${local.slice(0, 4)} ${local.slice(4)}`;
}

/** "59171234567" → "7123 4567" (to prefill the input next to the +591 prefix). */
export function formatLocalPhone(stored: string | null | undefined): string {
  if (!stored) return "";
  const local = toLocalDigits(stored);
  return local.length === 8 ? `${local.slice(0, 4)} ${local.slice(4)}` : local;
}
