import { ImageResponse } from "next/og";
import { getMarket } from "@/lib/gno";
import { formatGnot, formatPct } from "@/lib/format";

export const alt = "Clarity prediction market";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#eef1f6";
const SUBTLE = "#98a1b3";
const YES = "#34d399";
const NO = "#fb7185";

/** Per-market social card, so a shared link shows the question and live odds. */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const raw = (await params).id;
  const id = /^\d{1,9}$/.test(raw) ? Number(raw) : 0;
  let market = null;
  try { market = id ? await getMarket(id) : null; } catch { market = null; }

  const title = market?.title ?? "Prediction markets, made clear.";
  const yes = market ? market.yesBps : 5000;
  const volume = market ? formatGnot(BigInt(market.yesPool) + BigInt(market.noPool)) : "0";

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0a0c10", color: INK, padding: 72 }}>
        <div style={{ display: "flex", fontSize: 32, fontWeight: 700, color: "#7c9cff" }}>Clarity</div>
        <div style={{ display: "flex", fontSize: title.length > 70 ? 54 : 68, fontWeight: 700, lineHeight: 1.1, letterSpacing: -1 }}>{title}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", width: "100%", height: 20, borderRadius: 10, background: NO, overflow: "hidden" }}>
            <div style={{ display: "flex", width: `${yes / 100}%`, background: YES }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 34 }}>
            <div style={{ display: "flex", color: YES, fontWeight: 700 }}>{`Yes ${formatPct(yes)}`}</div>
            <div style={{ display: "flex", color: SUBTLE }}>{market ? `${volume} GNOT staked · Gno.land` : "Gno.land"}</div>
            <div style={{ display: "flex", color: NO, fontWeight: 700 }}>{`No ${formatPct(10_000 - yes)}`}</div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
