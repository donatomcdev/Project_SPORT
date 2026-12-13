/** Receipt rules shared by the upload component (RF-08). */

export const RECEIPT_MAX_BYTES = 5 * 1024 * 1024;
export const RECEIPT_TARGET_BYTES = 1024 * 1024;
export const RECEIPT_ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

/** Spanish error for a file that cannot be uploaded, or null when it is fine. */
export function validateReceipt(file: { type: string; size: number }): string | null {
  if (!EXTENSIONS[file.type]) return "Sube una foto (JPG, PNG o WEBP) o un PDF.";
  if (file.size > RECEIPT_MAX_BYTES) return "El archivo pesa más de 5 MB. Elige otro o toma una captura.";
  return null;
}

/** Storage path inside the private 'receipts' bucket: {uid}/{bookingId}-{timestamp}.{ext}. */
export function receiptPath(userId: string, bookingId: string, mimeType: string, now = Date.now()): string {
  return `${userId}/${bookingId}-${now}.${EXTENSIONS[mimeType] ?? "bin"}`;
}
