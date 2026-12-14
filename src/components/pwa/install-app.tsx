"use client";

import { Download, Share, SquarePlus, X } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/*
 * "Instala la app": Android/Chrome shows the browser's own install dialog
 * (beforeinstallprompt); iPhone/iPad Safari has no such API, so we explain
 * Compartir → "Agregar a inicio". Hidden when already installed or dismissed.
 */

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const DISMISS_KEY = "vicos-install-dismissed";

// The browser may fire the event before React mounts: keep it at module level.
let deferred: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as InstallPromptEvent;
    listeners.forEach((l) => l());
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    listeners.forEach((l) => l());
  });
}

type Mode = "hidden" | "prompt" | "ios";

function detectMode(): Mode {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone || localStorage.getItem(DISMISS_KEY)) return "hidden";
  if (deferred) return "prompt";
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  return ios ? "ios" : "hidden";
}

export function InstallApp({ className }: { className?: string }) {
  const [mode, setMode] = useState<Mode>("hidden");
  const [steps, setSteps] = useState(false);

  useEffect(() => {
    const update = () => setMode(detectMode());
    update();
    listeners.add(update);
    return () => {
      listeners.delete(update);
    };
  }, []);

  if (mode === "hidden") return null;

  function dismiss() {
    localStorage.setItem(DISMISS_KEY, "1");
    setMode("hidden");
  }

  async function install() {
    if (!deferred) return;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    deferred = null;
    if (outcome === "accepted") setMode("hidden");
    else setMode(detectMode());
  }

  return (
    <section className={cn("relative flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-card", className)} aria-labelledby="install-heading">
      <button
        type="button"
        onClick={dismiss}
        aria-label="No mostrar de nuevo"
        className="absolute top-1 right-1 flex size-11 items-center justify-center rounded-full text-ink-500 hover:bg-ink-100"
      >
        <X className="size-4" aria-hidden />
      </button>
      <div className="flex items-center gap-3 pr-8">
        {/* eslint-disable-next-line @next/next/no-img-element -- small static icon */}
        <img src="/icons/maskable-192.png" alt="" className="size-12 shrink-0 rounded-xl" />
        <div className="flex flex-col">
          <h2 id="install-heading" className="text-[15px] font-semibold text-ink-900">Instala la app</h2>
          <p className="text-xs leading-[1.4] text-ink-500">Abre Vico&apos;s Sport desde la pantalla de inicio de tu celular, como cualquier app.</p>
        </div>
      </div>

      {mode === "prompt" ? (
        <Button size="xl" className="w-full bg-green-600 text-white hover:bg-green-700" onClick={install}>
          <Download aria-hidden /> Instalar app
        </Button>
      ) : steps ? (
        <ol className="flex flex-col gap-2 rounded-xl bg-green-50 p-3 text-sm text-ink-700">
          <li className="leading-6">
            <span className="font-semibold text-ink-900">1.</span> Toca <Share className="mx-0.5 inline size-4 align-[-3px] text-blue-600" aria-hidden /><b>Compartir</b> en Safari.
          </li>
          <li className="leading-6">
            <span className="font-semibold text-ink-900">2.</span> Elige <SquarePlus className="mx-0.5 inline size-4 align-[-3px]" aria-hidden /><b>Agregar a inicio</b>.
          </li>
          <li className="leading-6">
            <span className="font-semibold text-ink-900">3.</span> Toca <b>Agregar</b>.
          </li>
        </ol>
      ) : (
        <Button size="xl" variant="outline" className="w-full" onClick={() => setSteps(true)}>
          <SquarePlus aria-hidden /> Cómo instalarla en iPhone
        </Button>
      )}
    </section>
  );
}
