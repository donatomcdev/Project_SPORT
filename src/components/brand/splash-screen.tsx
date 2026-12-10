import { Logo } from "./logo";

/** S0 · Splash: shown while a route loads (Figma node 15:238). */
export function SplashScreen() {
  return (
    <div
      role="status"
      aria-label="Cargando"
      className="relative flex min-h-dvh flex-1 flex-col items-center justify-center overflow-hidden bg-pitch-900"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative SVG */}
      <img
        src="/brand/splash-glow.svg"
        alt=""
        width={420}
        height={420}
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[60%]"
      />
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative SVG */}
      <img
        src="/brand/splash-lines.svg"
        alt=""
        width={360}
        height={780}
        className="pointer-events-none absolute top-1/2 left-1/2 h-[780px] w-[360px] -translate-x-1/2 -translate-y-1/2"
      />
      <div className="relative flex flex-col items-center gap-5 pb-16">
        <Logo width={180} priority />
        <p className="font-display text-[14px] leading-[1.2] tracking-[0.12em] text-green-100 not-italic font-bold">
          Reserva tu cancha
        </p>
      </div>
      <div className="absolute bottom-[68px] flex flex-col items-center gap-6">
        {/* eslint-disable-next-line @next/next/no-img-element -- decorative SVG */}
        <img
          src="/brand/splash-loading.svg"
          alt=""
          width={40}
          height={8}
          className="animate-pulse"
        />
        <p className="text-xs text-green-100/70">Cancha de futsal</p>
      </div>
    </div>
  );
}
