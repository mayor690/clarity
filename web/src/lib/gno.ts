import "server-only";
import { IS_MAINNET, REALM_PATH } from "./config";
import type { Market, MarketList, PortfolioItem, Position, Stats, Trade } from "./types";

/** RPC endpoint is server-only: the browser never talks to the node directly. */
const RPC_URL = process.env.GNO_RPC_URL ?? (IS_MAINNET ? "https://rpc.gno.land:443" : "https://rpc.onyx.testnets.gno.land:443");

export class GnoError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "GnoError";
  }
}

const ADDRESS_RE = /^g1[a-z0-9]{38}$/;
export const isAddress = (s: string): boolean => ADDRESS_RE.test(s);

interface AbciResponse {
  result?: { response?: { ResponseBase?: { Data?: string | null; Error?: unknown } } };
  error?: { message?: string; data?: string };
}

/**
 * Evaluates `Pkg.Func(args)` on the realm via vm/qeval and returns the decoded
 * JSON payload. Every view in the realm returns a single JSON string, which
 * qeval prints as `("<go-quoted-json>" string)`.
 */
async function qeval<T>(expr: string): Promise<T> {
  const init: RequestInit = {
    method: "POST",
    headers: { "content-type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "abci_query",
      params: { path: "vm/qeval", data: Buffer.from(`${REALM_PATH}.${expr}`).toString("base64") },
    }),
  };

  // Public RPC nodes occasionally hiccup or rate-limit: retry once, honouring Retry-After, before giving up.
  let res: Response | null = null;
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      res = await fetch(RPC_URL, { ...init, signal: AbortSignal.timeout(10_000) });
      if (res.ok || (res.status !== 429 && res.status < 500)) break;
      const wait = Math.min(2_000, Number(res.headers.get("retry-after") ?? 0) * 1000 || 400);
      lastError = new Error(`HTTP ${res.status}`);
      if (attempt === 0) await new Promise((r) => setTimeout(r, wait));
    } catch (cause) {
      lastError = cause;
      res = null;
      if (attempt === 0) await new Promise((r) => setTimeout(r, 400));
    }
  }
  if (!res) throw new GnoError("Could not reach the Gno.land node.", { cause: lastError });
  if (!res.ok) throw new GnoError(`Node responded with HTTP ${res.status}.`);

  const body = (await res.json()) as AbciResponse;
  if (body.error) throw new GnoError(body.error.data ?? body.error.message ?? "RPC error.");
  const base = body.result?.response?.ResponseBase;
  if (base?.Error) throw new GnoError("The realm rejected the query. Is it deployed at the configured path?");

  const raw = Buffer.from(base?.Data ?? "", "base64").toString("utf8");
  const match = /^\(\s*("(?:[^"\\]|\\.)*")\s+string\s*\)\s*$/s.exec(raw);
  if (!match?.[1]) throw new GnoError("Unexpected response format from the realm.");
  try {
    const json = JSON.parse(match[1]) as string; // unquote Go string literal
    return JSON.parse(json) as T;
  } catch (cause) {
    throw new GnoError("Could not parse the realm response.", { cause });
  }
}

export const getStats = (): Promise<Stats> => qeval<Stats>("StatsJSON()");

export const listMarkets = (offset = 0, limit = 100): Promise<MarketList> =>
  qeval<MarketList>(`ListJSON(${offset}, ${limit})`);

export const getMarket = (id: number): Promise<Market | null> => qeval<Market | null>(`MarketJSON(${id})`);

export const getActivity = (id: number): Promise<Trade[]> => qeval<Trade[]>(`ActivityJSON(${id})`);

export function getPosition(id: number, addr: string): Promise<Position | null> {
  if (!isAddress(addr)) throw new GnoError("Invalid address.");
  return qeval<Position | null>(`PositionJSON(${id}, "${addr}")`);
}

export function getPortfolio(addr: string): Promise<PortfolioItem[]> {
  if (!isAddress(addr)) throw new GnoError("Invalid address.");
  return qeval<PortfolioItem[]>(`UserJSON("${addr}")`);
}

/** The account's spendable GNOT on this app's chain, in ugnot. Used to warn before a transaction that cannot pay its fee. */
export async function getBalance(addr: string): Promise<bigint> {
  const res = await fetch(RPC_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "abci_query", params: { path: `bank/balances/${addr}`, data: "" } }),
  });
  if (!res.ok) throw new GnoError(`Node responded with HTTP ${res.status}.`);
  const body = (await res.json()) as AbciResponse;
  if (body.error) throw new GnoError(body.error.data ?? body.error.message ?? "RPC error.");
  const raw = Buffer.from(body.result?.response?.ResponseBase?.Data ?? "", "base64").toString("utf8");
  const match = /(\d+)ugnot/.exec(raw);
  return match?.[1] ? BigInt(match[1]) : 0n;
}
