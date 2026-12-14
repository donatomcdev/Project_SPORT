"use client";

import { Camera, Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useTransition } from "react";
import { toast } from "sonner";

import { removeAvatar, updateAvatar } from "@/lib/actions/profile";
import { compressImage } from "@/lib/image-compress";
import { createClient } from "@/lib/supabase/client";

const ACCEPT = "image/jpeg,image/png,image/webp";
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** "Cambiar foto": picks a photo from the gallery, shrinks it and uploads it to avatars/{uid}/. */
export function AvatarUpload({ userId, hasPhoto }: { userId: string; hasPhoto: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, start] = useTransition();

  function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!EXT[file.type]) {
      toast.error("Elige una imagen JPG, PNG o WebP.");
      return;
    }
    start(async () => {
      const small = await compressImage(file, 300 * 1024, 512);
      if (small.size > 2 * 1024 * 1024) {
        toast.error("La foto pesa demasiado. Prueba con otra.");
        return;
      }
      const path = `${userId}/${Date.now()}.${EXT[small.type] ?? "jpg"}`;
      const supabase = createClient();
      const { error } = await supabase.storage.from("avatars").upload(path, small, { contentType: small.type });
      if (error) {
        toast.error("No se pudo subir la foto. Inténtalo de nuevo.");
        return;
      }
      const result = await updateAvatar(path);
      if (result.error !== null) {
        toast.error(result.error);
        return;
      }
      toast.success("Foto de perfil actualizada.");
      router.refresh();
    });
  }

  function remove() {
    start(async () => {
      const result = await removeAvatar();
      if (result.error !== null) {
        toast.error(result.error);
        return;
      }
      toast.success("Foto quitada. Se mostrarán tus iniciales.");
      router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={() => input.current?.click()}
        className="flex h-11 items-center gap-2 rounded-full bg-white/15 px-4 text-sm font-semibold text-white hover:bg-white/25 disabled:opacity-60"
      >
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Camera className="size-4" aria-hidden />}
        {hasPhoto ? "Cambiar foto" : "Subir foto"}
      </button>
      {hasPhoto && (
        <button
          type="button"
          disabled={busy}
          onClick={remove}
          aria-label="Quitar foto"
          className="flex size-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 disabled:opacity-60"
        >
          <Trash2 className="size-4" aria-hidden />
        </button>
      )}
      <input ref={input} type="file" accept={ACCEPT} className="hidden" onChange={pick} />
    </div>
  );
}
