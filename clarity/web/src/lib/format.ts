export const UGNOT = 1_000_000n;

/** 1234500000n -> "1,234.5". Trims trailing zeros, max 2 decimals. */
export function formatGnot(value: bigint | string, maxDecimals = 2): string {
  const v = typeof value === "string" ? BigInt(value) : value;
  const whole = v / UGNOT;
  const frac = v % UGNOT;
  const wholeStr = whole.toLocaleString("en-US");
  if (frac === 0n || maxDecimals === 0) return wholeStr;
  const fracStr = frac.toString().padStart(6, "0").slice(0, maxDecimals).replace(/0+$/, "");
  return fracStr ? `${wholeStr}.${fracStr}` : wholeStr;
}

/** "2.5" -> 2500000n. Returns null for empty/invalid/negative/over-precise input. */
export function parseGnot(input: string): bigint | null {
  const s = input.trim();
  if (!/^\d+(\.\d{1,6})?$/.test(s)) return null;
  const [w = "0", f = ""] = s.split(".");
  return BigInt(w) * UGNOT + BigInt(f.padEnd(6, "0"));
}

export function formatPct(bps: number): string {
  return `${Math.round(bps / 100)}%`;
}

export function shortAddr(addr: string): string {
  return addr.length > 14 ? `${addr.slice(0, 7)}…${addr.slice(-5)}` : addr;
}

export function formatDateTime(unix: number): string {
  return new Date(unix * 1000).toLocaleString("en-US", {
    month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit",
  });
}

/** Human countdown, e.g. "2d 4h", "3h 12m", "45s". */
export function formatRemaining(seconds: number): string {
  if (seconds <= 0) return "0s";
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export function timeAgo(unix: number, nowMs: number): string {
  const diff = Math.max(0, Math.floor(nowMs / 1000) - unix);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}
