import { ImageResponse } from "next/og";
import { getMarket } from "@/lib/gno";
import { formatGnot, formatPct } from "@/lib/format";
import { BODY, DISPLAY, Frame, Mark, OG, OG_SIZE, Pill, brandResponse, ogFonts } from "@/lib/og";

export const alt = "Clarity prediction market";
export const size = OG_SIZE;
export const contentType = "image/png";

const STATE_LABEL = { open: "Open", awaiting: "Awaiting resolution", resolved: "Resolved", void: "Void: refunds open" } as const;

/** Per-market social card, so a shared link shows the question and live odds. */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const raw = (await params).id;
  const id = /^\d{1,9}$/.test(raw) ? Number(raw) : 0;
  let market = null;
  try { market = id ? await getMarket(id) : null; } catch { market = null; }
  if (!market) return brandResponse();

  const yes = market.yesBps;
  const volume = formatGnot(BigInt(market.yesPool) + BigInt(market.noPool));
  const t = market.title;
  const fontSize = t.length > 90 ? 50 : t.length > 60 ? 60 : 72;

  const fonts = await ogFonts();

  return new ImageResponse(
    (
      <Frame>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <Mark size={48} />
              <div style={{ display: "flex", fontFamily: DISPLAY, fontSize: 34, fontWeight: 700, letterSpacing: -1 }}>Clarity</div>
            </div>
            <Pill>{market.outcome !== "none" ? `Resolved: ${market.outcome.toUpperCase()}` : STATE_LABEL[market.state]}</Pill>
          </div>

          <div style={{ display: "flex", fontFamily: DISPLAY, fontSize, fontWeight: 700, lineHeight: 1.08, letterSpacing: -2 }}>{t}</div>

          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontFamily: DISPLAY, fontSize: 40, fontWeight: 700 }}>
              <div style={{ display: "flex", color: OG.yes }}>{`Yes ${formatPct(yes)}`}</div>
              <div style={{ display: "flex", color: OG.no }}>{`No ${formatPct(10_000 - yes)}`}</div>
            </div>
            <div style={{ display: "flex", width: "100%", height: 22, borderRadius: 11, background: OG.no, overflow: "hidden" }}>
              <div style={{ display: "flex", width: `${yes / 100}%`, background: OG.yes }} />
            </div>
            <div style={{ display: "flex", fontFamily: BODY, fontSize: 26, fontWeight: 500, color: OG.subtle }}>{`${volume} GNOT staked · ${market.traders} ${market.traders === 1 ? "trader" : "traders"} · on Gno.land`}</div>
          </div>
        </div>
      </Frame>
    ),
    { ...OG_SIZE, fonts },
  );
}
