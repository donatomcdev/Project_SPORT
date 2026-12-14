"use client";

import { ImagePlus, Loader2, QrCode, Trash2, Upload } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { saveCourtInfo, setCourtPhotos, setPaymentQr } from "@/lib/actions/settings";
import { osmEmbedUrl } from "@/lib/court";
import type { AdminSettings } from "@/lib/data/settings-admin";
import { compressImage } from "@/lib/image-compress";
import { paymentQrStatus, qrAgeLabel } from "@/lib/payment-qr";
import { formatLocalPhone } from "@/lib/phone";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

import { FIELD, Field, SaveButton, SettingsCard, useSave } from "./ui";

const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp";
const MAX_BYTES = 5 * 1024 * 1024;
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

const publicUrl = (path: string) => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/public-assets/${path}`;

/** Compresses (if large) and uploads an image to public-assets/{folder}/…; returns its path. */
async function uploadImage(file: File, folder: string): Promise<string> {
  if (!EXT[file.type]) throw new Error("Solo se aceptan imágenes JPG, PNG o WebP.");
  const upload = await compressImage(file, 1024 * 1024);
  if (upload.size > MAX_BYTES) throw new Error("La imagen pesa más de 5 MB.");
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${EXT[upload.type] ?? "jpg"}`;
  const { error } = await createClient().storage.from("public-assets").upload(path, upload, { contentType: upload.type, upsert: false });
  if (error) throw new Error("No se pudo subir la imagen. Inténtalo de nuevo.");
  return path;
}

/** A6 · Cancha: public info, rules, bank details, payment QR, photos and map. */
export function CourtEditor({ settings }: { settings: AdminSettings }) {
  const [v, setV] = useState({
    courtName: settings.courtName,
    address: settings.address,
    latitude: settings.latitude == null ? "" : String(settings.latitude),
    longitude: settings.longitude == null ? "" : String(settings.longitude),
    whatsappPhone: formatLocalPhone(settings.whatsappPhone),
    rulesText: settings.rulesText,
    bankDetails: settings.bankDetails,
  });
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV((p) => ({ ...p, [k]: e.target.value }));
  const { busy, save } = useSave();

  const lat = Number(v.latitude);
  const lng = Number(v.longitude);
  const hasMap = v.latitude !== "" && v.longitude !== "" && Number.isFinite(lat) && Number.isFinite(lng);

  function submit() {
    save(
      () =>
        saveCourtInfo({
          ...v,
          latitude: v.latitude === "" ? undefined : v.latitude.replace(",", "."),
          longitude: v.longitude === "" ? undefined : v.longitude.replace(",", "."),
        }),
      "Datos de la cancha guardados.",
    );
  }

  return (
    <>
      <SettingsCard title="Datos de la cancha">
        <Field label="Nombre">
          <input value={v.courtName} onChange={set("courtName")} maxLength={60} className={FIELD} />
        </Field>
        <Field label="Dirección">
          <input value={v.address} onChange={set("address")} maxLength={160} className={FIELD} />
        </Field>
        <Field label="WhatsApp" hint="Los clientes te escriben a este número.">
          <div className="flex items-center gap-2">
            <span className="flex h-12 items-center rounded-xl bg-ink-100 px-3 text-sm font-semibold text-ink-700">+591</span>
            <input inputMode="tel" value={v.whatsappPhone} onChange={set("whatsappPhone")} placeholder="6990 9177" className={FIELD} />
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Latitud">
            <input inputMode="decimal" value={v.latitude} onChange={set("latitude")} placeholder="-16.70" className={FIELD} />
          </Field>
          <Field label="Longitud">
            <input inputMode="decimal" value={v.longitude} onChange={set("longitude")} placeholder="-68.00" className={FIELD} />
          </Field>
        </div>
        <p className="text-xs text-ink-500">
          Para obtenerlas: en Google Maps mantén presionado el punto de la cancha y copia los dos números que aparecen.
        </p>
        {hasMap && (
          <iframe
            title="Mapa de la cancha"
            src={osmEmbedUrl(lat, lng)}
            className="h-48 w-full rounded-xl border-0 bg-ink-100"
            loading="lazy"
          />
        )}
      </SettingsCard>

      <SettingsCard title="Reglas" subtitle="Una regla por línea. Se muestran en la página Reglas.">
        <textarea value={v.rulesText} onChange={set("rulesText")} rows={7} maxLength={3000} className={cn(FIELD, "h-auto py-2.5 leading-[1.45]")} />
      </SettingsCard>

      <SettingsCard title="Datos bancarios" subtitle="Una línea por dato, con el formato «Etiqueta: valor». Se muestran en la pantalla de pago.">
        <textarea value={v.bankDetails} onChange={set("bankDetails")} rows={4} maxLength={500} placeholder={"Banco: BCP\nN.º de cuenta: 000-0000000\nTitular: Nombre Apellido"} className={cn(FIELD, "h-auto py-2.5 leading-[1.45]")} />
      </SettingsCard>

      <SaveButton busy={busy} onClick={submit}>Guardar datos de la cancha</SaveButton>

      <QrEditor path={settings.paymentQrPath} updatedAt={settings.paymentQrUpdatedAt} />
      <PhotosEditor photos={settings.photos} />
    </>
  );
}

function QrEditor({ path, updatedAt }: { path: string | null; updatedAt: string | null }) {
  const status = paymentQrStatus(path, updatedAt);
  const input = useRef<HTMLInputElement>(null);
  const [busy, start] = useTransition();
  const { save } = useSave();

  function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    start(async () => {
      try {
        const newPath = await uploadImage(file, "qr");
        save(() => setPaymentQr(newPath), "QR de pago actualizado.");
      } catch (err) {
        toast.error((err as Error).message);
      }
    });
  }

  return (
    <SettingsCard title="QR de pago" subtitle="Es el QR que ven los clientes para pagar el adelanto. Sube uno nuevo cada domingo: dura una semana.">
      <div className="flex items-center gap-4">
        <span className="flex size-28 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-ink-100">
          {path ? (
            // eslint-disable-next-line @next/next/no-img-element -- public asset preview
            <img src={publicUrl(path)} alt="QR de pago actual" className="size-full object-contain" />
          ) : (
            <QrCode className="size-10 text-ink-300" aria-hidden />
          )}
        </span>
        <button
          type="button"
          disabled={busy}
          onClick={() => input.current?.click()}
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border-[1.5px] border-ink-200 text-sm font-semibold text-ink-900 disabled:opacity-50"
        >
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Upload className="size-4" aria-hidden />}
          {path ? "Cambiar QR" : "Subir QR"}
        </button>
        <input ref={input} type="file" accept={IMAGE_ACCEPT} className="hidden" onChange={pick} />
      </div>
      {status.state !== "missing" && (
        <p className={cn("text-sm font-semibold", status.state === "stale" ? "text-state-noshow-ink" : "text-state-confirmed")}>
          {qrAgeLabel(status.days)}
          {status.state === "stale" && " · ya venció, sube el de esta semana"}
        </p>
      )}
    </SettingsCard>
  );
}

function PhotosEditor({ photos }: { photos: string[] }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, start] = useTransition();
  const { save } = useSave();

  function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, 8 - photos.length);
    e.target.value = "";
    if (!files.length) return;
    start(async () => {
      try {
        const added: string[] = [];
        for (const f of files) added.push(await uploadImage(f, "photos"));
        save(() => setCourtPhotos([...photos, ...added]), added.length === 1 ? "Foto agregada." : `${added.length} fotos agregadas.`);
      } catch (err) {
        toast.error((err as Error).message);
      }
    });
  }

  return (
    <SettingsCard title="Fotos de la cancha" subtitle="Hasta 8 fotos. Se muestran en Inicio, en el orden en que las subes.">
      <ul className="grid grid-cols-3 gap-2">
        {photos.map((p, i) => (
          <li key={p} className="relative aspect-square overflow-hidden rounded-xl bg-ink-100">
            {/* eslint-disable-next-line @next/next/no-img-element -- public asset preview */}
            <img src={publicUrl(p)} alt={`Foto ${i + 1} de la cancha`} className="size-full object-cover" />
            
            <button
              type="button"
              aria-label={`Quitar foto ${i + 1}`}
              onClick={() => save(() => setCourtPhotos(photos.filter((x) => x !== p), [p]), "Foto quitada.")}
              className="absolute top-1 right-1 flex size-9 items-center justify-center rounded-full bg-white/90"
            >
              <Trash2 className="size-4 text-brand-red" aria-hidden />
            </button>
          </li>
        ))}
        {photos.length < 8 && (
          <li>
            <button
              type="button"
              disabled={busy}
              onClick={() => input.current?.click()}
              className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-xl border-[1.5px] border-dashed border-ink-300 text-xs font-semibold text-ink-700 disabled:opacity-50"
            >
              {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <ImagePlus className="size-5" aria-hidden />}
              Agregar
            </button>
          </li>
        )}
      </ul>
      <input ref={input} type="file" accept={IMAGE_ACCEPT} multiple className="hidden" onChange={pick} />
    </SettingsCard>
  );
}
