/**
 * Hands an image to the phone's share sheet ("Guardar imagen", WhatsApp…) or,
 * on computers and browsers without file sharing, downloads it.
 */
export async function shareOrDownload(
  blob: Blob,
  fileName: string,
  share: { title: string; text?: string },
): Promise<"shared" | "downloaded" | "cancelled"> {
  const file = new File([blob], fileName, { type: blob.type || "image/png" });
  const touch = window.matchMedia("(pointer: coarse)").matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], ...share });
      return "shared";
    } catch (e) {
      if ((e as DOMException).name === "AbortError") return "cancelled"; // closed the sheet
      // Some browsers refuse share() for this file type: fall back to download.
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return "downloaded";
}
