import { TrendingUp } from "lucide-react";
import type { Market, Trade } from "@/lib/types";
import { oddsHistory } from "@/lib/history";
import { formatPct } from "@/lib/format";
import { Card } from "@/components/ui/card";

const W = 640, H = 220, L = 40, R = 14, T = 14, B = 28;

const shortDate = (unix: number) => new Date(unix * 1000).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** How the Yes probability moved over the life of the market, rebuilt from real pools and trades. */
export function OddsChart({ market, trades }: { market: Market; trades: Trade[] }) {
  const { points, complete } = oddsHistory(market, trades, Math.floor(Date.now() / 1000));
  const t0 = points[0]!.t;
  const t1 = points[points.length - 1]!.t;
  const span = Math.max(1, t1 - t0);
  const x = (t: number) => L + ((t - t0) / span) * (W - L - R);
  const y = (bps: number) => T + (1 - bps / 10_000) * (H - T - B);

  // Step line: odds jump at the moment a stake lands, then hold.
  let line = `M ${x(points[0]!.t).toFixed(1)} ${y(points[0]!.yesBps).toFixed(1)}`;
  for (let i = 1; i < points.length; i++) {
    const p = points[i]!;
    line += ` H ${x(p.t).toFixed(1)} V ${y(p.yesBps).toFixed(1)}`;
  }
  const area = `${line} V ${H - B} H ${L} Z`;
  const first = points[0]!, last = points[points.length - 1]!;
  const delta = Math.round((last.yesBps - first.yesBps) / 100);
  const hasData = trades.length > 0;

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-semibold"><TrendingUp className="size-4 text-accent" aria-hidden /> Odds over time</h2>
        {hasData && (
          <p className="text-right text-sm tabular">
            <span className="font-semibold text-yes">Yes {formatPct(last.yesBps)}</span>
            {delta !== 0 && <span className={delta > 0 ? "ml-2 text-yes" : "ml-2 text-no"}>{delta > 0 ? "▲" : "▼"} {Math.abs(delta)} pts</span>}
          </p>
        )}
      </div>

      <div className="relative mt-4">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={hasData ? `Yes probability moved from ${formatPct(first.yesBps)} to ${formatPct(last.yesBps)}` : "No trades yet"}>
          <defs>
            <linearGradient id="oc-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--yes)" stopOpacity="0.32" />
              <stop offset="1" stopColor="var(--yes)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0, 2500, 5000, 7500, 10000].map((g) => (
            <g key={g}>
              <line x1={L} x2={W - R} y1={y(g)} y2={y(g)} stroke="var(--line-strong)" strokeDasharray={g === 5000 ? "5 5" : "1 6"} strokeOpacity={g === 5000 ? 0.9 : 0.5} />
              {g % 5000 === 0 && <text x={L - 8} y={y(g) + 4} textAnchor="end" fontSize="11" fill="var(--faint)" className="tabular">{g / 100}%</text>}
            </g>
          ))}
          {hasData && (
            <>
              <path d={area} fill="url(#oc-fill)" className="rise" />
              <path d={line} fill="none" stroke="var(--yes)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" pathLength={1} className="draw-line" />
              <circle cx={x(last.t)} cy={y(last.yesBps)} r="9" fill="var(--yes)" className="ping-soft" />
              <circle cx={x(last.t)} cy={y(last.yesBps)} r="4.5" fill="var(--yes)" stroke="var(--surface)" strokeWidth="2" />
            </>
          )}
          <text x={L} y={H - 6} fontSize="11" fill="var(--faint)">{shortDate(t0)}</text>
          <text x={W - R} y={H - 6} textAnchor="end" fontSize="11" fill="var(--faint)">{market.state === "open" ? "Now" : shortDate(t1)}</text>
        </svg>
        {!hasData && (
          <p className="absolute inset-0 grid place-items-center px-6 text-center text-sm text-subtle">The odds start at 50/50. This chart fills in as soon as the first stake lands.</p>
        )}
      </div>
      {hasData && !complete && <p className="mt-2 text-xs text-faint">Showing the most recent stakes. Earlier history is summarised in the first point.</p>}
    </Card>
  );
}
