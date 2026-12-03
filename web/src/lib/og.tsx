import { ImageResponse } from "next/og";
import type { ReactNode } from "react";

/** Shared social-card building blocks, so every preview looks like one brand. */
export const OG_SIZE = { width: 1200, height: 630 } as const;
export const OG = { canvas: "#0a0c10", ink: "#eef1f6", subtle: "#98a1b3", faint: "#667085", accent: "#7c9cff", yes: "#34d399", no: "#fb7185" } as const;

type OgFont = { name: string; data: ArrayBuffer; weight: 400 | 500 | 700; style: "normal" };

async function googleFont(family: string, weight: number): Promise<ArrayBuffer | null> {
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@${weight}`)).text();
    const url = /src: url\((.+?)\) format\('(?:opentype|truetype)'\)/.exec(css)?.[1];
    if (!url) return null;
    const res = await fetch(url);
    return res.ok ? await res.arrayBuffer() : null;
  } catch { return null; }
}

/** Brand fonts for social cards. Falls back to the built-in font if Google Fonts is unreachable. */
export async function ogFonts(): Promise<OgFont[]> {
  const [bold, body] = await Promise.all([googleFont("Space Grotesk", 700), googleFont("DM Sans", 500)]);
  const out: OgFont[] = [];
  if (bold) out.push({ name: "Space Grotesk", data: bold, weight: 700, style: "normal" });
  if (body) out.push({ name: "DM Sans", data: body, weight: 500, style: "normal" });
  return out;
}

export const DISPLAY = '"Space Grotesk", sans-serif';
export const BODY = '"DM Sans", sans-serif';

/** The Clarity mark: a gradient ring around a solid core. */
export function Mark({ size = 56 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <defs>
        <linearGradient id="m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={OG.accent} /><stop offset="1" stopColor={OG.yes} /></linearGradient>
      </defs>
      <circle cx="32" cy="32" r="24" stroke="url(#m)" strokeWidth="7" />
      <circle cx="32" cy="32" r="9" fill="url(#m)" />
    </svg>
  );
}

/** Concentric rings with a Yes and a No orb: decorative, carries no data. */
export function Rings({ size = 460 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 400 400" fill="none">
      <defs>
        <linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={OG.accent} /><stop offset="1" stopColor={OG.yes} /></linearGradient>
        <radialGradient id="g" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor={OG.accent} stopOpacity="0.4" /><stop offset="1" stopColor={OG.accent} stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="200" cy="200" r="190" fill="url(#g)" />
      <circle cx="200" cy="200" r="176" stroke="#ffffff" strokeOpacity="0.12" strokeWidth="2" strokeDasharray="3 11" />
      <circle cx="200" cy="200" r="126" stroke="#ffffff" strokeOpacity="0.14" strokeWidth="2" strokeDasharray="2 8" />
      <circle cx="200" cy="200" r="78" stroke="url(#r)" strokeWidth="9" />
      <circle cx="200" cy="200" r="28" fill="url(#r)" />
      <circle cx="318" cy="92" r="13" fill={OG.yes} />
      <circle cx="318" cy="92" r="26" fill={OG.yes} fillOpacity="0.18" />
      <circle cx="74" cy="304" r="11" fill={OG.no} />
      <circle cx="74" cy="304" r="23" fill={OG.no} fillOpacity="0.18" />
    </svg>
  );
}

/** Dark canvas with soft colour pools and a hairline frame. */
export function Frame({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        width: "100%", height: "100%", display: "flex", position: "relative", color: OG.ink, background: OG.canvas,
        backgroundImage: `radial-gradient(circle at 12% 0%, rgba(124,156,255,0.30), rgba(10,12,16,0) 46%), radial-gradient(circle at 100% 100%, rgba(52,211,153,0.20), rgba(10,12,16,0) 44%)`,
      }}
    >
      <div style={{ position: "absolute", inset: 22, display: "flex", border: "1px solid rgba(255,255,255,0.14)", borderRadius: 28 }} />
      <div style={{ position: "relative", display: "flex", width: "100%", height: "100%", padding: "68px 76px", fontFamily: BODY }}>{children}</div>
    </div>
  );
}

export function Pill({ children }: { children: ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", fontSize: 24, fontWeight: 500, whiteSpace: "nowrap", color: OG.subtle, border: "1px solid rgba(255,255,255,0.16)", background: "rgba(255,255,255,0.04)", borderRadius: 999, padding: "10px 22px" }}>{children}</div>
  );
}

export async function brandResponse() {
  const fonts = await ogFonts();
  return new ImageResponse(
    (
      <Frame>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "68%", height: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Mark size={56} />
            <div style={{ display: "flex", fontFamily: DISPLAY, fontSize: 40, fontWeight: 700, letterSpacing: -1 }}>Clarity</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontFamily: DISPLAY, fontSize: 86, fontWeight: 700, lineHeight: 1.02, letterSpacing: -3, whiteSpace: "nowrap" }}>Call it.</div>
            <div style={{ display: "flex", fontFamily: DISPLAY, fontSize: 86, fontWeight: 700, lineHeight: 1.06, letterSpacing: -3, color: OG.accent, whiteSpace: "nowrap" }}>Own the outcome.</div>
            <div style={{ display: "flex", marginTop: 24, fontSize: 30, fontWeight: 500, color: OG.subtle }}>Prediction markets on Gno.land.</div>
          </div>
          <div style={{ display: "flex", gap: 14 }}>
            <Pill>0% fees</Pill>
            <Pill>Refund guarantee</Pill>
            <Pill>Open-source realm</Pill>
          </div>
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center" }}>
          <Rings size={400} />
        </div>
      </Frame>
    ),
    { ...OG_SIZE, fonts },
  );
}
