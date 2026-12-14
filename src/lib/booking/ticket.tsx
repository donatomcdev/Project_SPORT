import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";

import { ImageResponse } from "next/og";

export type TicketData = {
  code: string;
  courtName: string;
  dateLine: string; // "Domingo 20 de diciembre de 2026"
  timeLine: string; // "12:00 – 13:00 · 1 h"
  customerName: string;
  total: string; // "Bs 70,00"
  deposit: string;
  balance: string;
  whatsapp: string | null; // "+591 6990 9177"
  address: string | null;
  issuedAt: string; // "14/12/2026 13:50"
};

export const TICKET_SIZE = { width: 720, height: 1060 } as const;

const ASSETS = path.join(process.cwd(), "src/assets");

type Assets = { logo: string; fonts: { name: string; data: Buffer; weight: 400 | 600 | 700 | 800; style: "normal" | "italic" }[] };
let assets: Promise<Assets> | null = null;

/** Logo and fonts (Satori needs .woff/.ttf, not .woff2), read once per server. */
function loadAssets(): Promise<Assets> {
  assets ??= (async () => {
    const read = (f: string) => readFile(path.join(ASSETS, f));
    const [logo, display, regular, semibold, bold] = await Promise.all([
      read("brand/logo-ticket.png"),
      read("fonts/barlow-condensed-latin-800-italic.woff"),
      read("fonts/geist-sans-latin-400-normal.woff"),
      read("fonts/geist-sans-latin-600-normal.woff"),
      read("fonts/geist-sans-latin-700-normal.woff"),
    ]);
    return {
      logo: `data:image/png;base64,${logo.toString("base64")}`,
      fonts: [
        { name: "Barlow", data: display, weight: 800, style: "italic" },
        { name: "Geist", data: regular, weight: 400, style: "normal" },
        { name: "Geist", data: semibold, weight: 600, style: "normal" },
        { name: "Geist", data: bold, weight: 700, style: "normal" },
      ],
    };
  })();
  return assets;
}

const DISPLAY = { fontFamily: "Barlow", fontStyle: "italic" as const, fontWeight: 800 };

const PITCH = "#123A24";
const PITCH_800 = "#1B4D31";
const YELLOW = "#FFC21A";
const RED = "#E3122B";
const INK_900 = "#111827";
const INK_500 = "#6B7280";
const INK_100 = "#F4F4F0";
const GREEN = "#15803D";

function Row({ label, value, strong, color }: { label: string; value: string; strong?: boolean; color?: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 0" }}>
      <span style={{ fontSize: 26, color: INK_500 }}>{label}</span>
      <span style={{ fontSize: strong ? 34 : 28, fontWeight: 700, color: color ?? INK_900 }}>{value}</span>
    </div>
  );
}

/**
 * The booking "boleta" as a PNG (Satori via next/og): logo, date and time,
 * name, amounts, the court's WhatsApp and address. Only for confirmed bookings.
 */
export async function renderTicket(t: TicketData): Promise<ImageResponse> {
  const { logo: src, fonts } = await loadAssets();
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: INK_100, padding: 32, fontFamily: "Geist" }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, background: "white", borderRadius: 32, overflow: "hidden" }}>
          {/* Header */}
          <div style={{ display: "flex", alignItems: "center", gap: 24, background: PITCH, padding: "32px 40px" }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- Satori needs a plain img */}
            <img src={src} width={96} height={132} alt="" />
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ ...DISPLAY, fontSize: 60, color: "white", lineHeight: 1 }}>{t.courtName.toUpperCase()}</span>
              <span style={{ fontSize: 24, color: YELLOW, fontWeight: 600 }}>Comprobante de reserva</span>
            </div>
          </div>

          {/* When */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, padding: "36px 40px 24px" }}>
            <span style={{ fontSize: 30, color: INK_500 }}>{t.dateLine}</span>
            <span style={{ ...DISPLAY, fontSize: 84, color: INK_900, lineHeight: 1 }}>{t.timeLine}</span>
            <div
              style={{ display: "flex", alignItems: "center", gap: 10, background: "#DCFCE7", color: GREEN, borderRadius: 999, padding: "8px 22px", fontSize: 24, fontWeight: 700 }}
            >
              <div style={{ display: "flex", width: 12, height: 12, borderRadius: 999, background: GREEN }} />
              CONFIRMADA
            </div>
          </div>

          {/* Details */}
          <div style={{ display: "flex", flexDirection: "column", padding: "0 48px" }}>
            <div style={{ display: "flex", borderTop: `3px dashed #E5E7EB` }} />
            <Row label="Código" value={t.code} />
            <Row label="A nombre de" value={t.customerName} />
            <div style={{ display: "flex", borderTop: `3px dashed #E5E7EB` }} />
            <Row label="Total" value={t.total} />
            <Row label="Adelanto pagado" value={t.deposit} color={GREEN} />
            <Row label="Saldo en la cancha" value={t.balance} strong color={RED} />
          </div>

          {/* Contact */}
          <div style={{ display: "flex", flexDirection: "column", gap: 14, margin: "auto 40px 36px", background: INK_100, borderRadius: 24, padding: "24px 28px" }}>
            {t.whatsapp && (
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <span style={{ display: "flex", fontSize: 22, color: "white", background: "#25D366", borderRadius: 10, padding: "4px 12px", fontWeight: 700 }}>WhatsApp</span>
                <span style={{ fontSize: 28, fontWeight: 700, color: INK_900 }}>{t.whatsapp}</span>
              </div>
            )}
            {t.address && (
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <span style={{ display: "flex", fontSize: 22, color: "white", background: PITCH_800, borderRadius: 10, padding: "4px 12px", fontWeight: 700 }}>Dirección</span>
                <span style={{ fontSize: 26, color: INK_900 }}>{t.address}</span>
              </div>
            )}
          </div>
        </div>
        <span style={{ display: "flex", justifyContent: "center", fontSize: 18, color: INK_500, marginTop: 16 }}>
          Emitido el {t.issuedAt} · Presenta este comprobante al llegar
        </span>
      </div>
    ),
    { ...TICKET_SIZE, fonts, headers: { "Cache-Control": "private, no-store" } },
  );
}
