/**
 * Adena wallet connection logic, kept free of React so it can be tested with a fake wallet.
 *
 * What Adena does (docs.adena.app): a site is approved PER CHAIN. `AddEstablish(name)` alone only approves the chain
 * that happens to be active, so an app that was approved on one network is "not connected" (error 1000) on another.
 * `AddEstablish(name, [chainId])` approves the chain the app actually uses. Mainnet (gnoland-1) is only listed while
 * Adena's Testnet Mode is off; Onyx (onyx-1) only while it is on.
 */

export interface AdenaResponse<T = unknown> {
  code?: number;
  status?: string;
  type?: string;
  message?: string;
  data?: T;
}

export interface AdenaApi {
  AddEstablish(name: string, chainIds?: string | string[]): Promise<AdenaResponse>;
  GetAccount(): Promise<AdenaResponse<{ address: string; chainId?: string }>>;
  GetNetwork(): Promise<AdenaResponse<{ chainId: string }>>;
  SwitchNetwork(chainId: string): Promise<AdenaResponse>;
  AddNetwork(network: { chainId: string; chainName: string; rpcUrl: string }): Promise<AdenaResponse>;
  DoContract(req: { messages: unknown[]; gasFee?: number; gasWanted?: number; memo?: string }): Promise<AdenaResponse<{ hash?: string }>>;
  /** Present in recent Adena builds. Used to notice account and network changes made inside the wallet. */
  On?(event: string, callback: (...args: unknown[]) => void): void;
}

export interface ChainInfo {
  id: string;
  name: string;
  rpcUrl: string;
  isMainnet: boolean;
}

export type FailureKind = "ok" | "already" | "rejected" | "not-connected" | "locked" | "no-account" | "unknown-network" | "wrong-network" | "other";

export class AdenaError extends Error {
  constructor(readonly kind: FailureKind, message: string) {
    super(message);
    this.name = "AdenaError";
  }
}

const text = (res?: AdenaResponse | null): string => `${res?.type ?? ""} ${res?.message ?? ""}`;

/** Maps an Adena response (or a thrown error turned into one) to a stable kind. */
export function classify(res?: AdenaResponse | null): FailureKind {
  if (!res) return "other";
  const failed = res.status === "failure" || (typeof res.code === "number" && res.code !== 0);
  if (!failed) return "ok";
  const t = text(res);
  if (res.code === 4001 || /ALREADY_CONNECTED/i.test(t)) return "already";
  if (res.code === 1000 || /NOT_CONNECTED/i.test(t)) return "not-connected";
  if (res.code === 2000 || /WALLET_LOCKED|wallet is locked/i.test(t)) return "locked";
  if (res.code === 3002 || /NO_ACCOUNT/i.test(t)) return "no-account";
  if (/UNADDED_NETWORK/i.test(t)) return "unknown-network";
  if (/reject|denied|cancel|declin|closed/i.test(t)) return "rejected";
  return "other";
}

export const isGood = (k: FailureKind): boolean => k === "ok" || k === "already";

const asResponse = (e: unknown): AdenaResponse => ({ status: "failure", message: e instanceof Error ? e.message : String(e) });
async function safe<T extends AdenaResponse>(p: () => Promise<T>): Promise<T | AdenaResponse> {
  try { return await p(); } catch (e) { return asResponse(e); }
}

/** One human sentence for each failure, naming the network and the fix. */
export function describe(kind: FailureKind, chain: ChainInfo, res?: AdenaResponse | null): string {
  switch (kind) {
    case "not-connected": return `Adena has not approved this site on ${chain.name} yet. Click Connect and approve the request in Adena.`;
    case "locked": return "Adena is locked. Open Adena, enter your password, then try again.";
    case "no-account": return "Adena has no account or network selected. Open Adena, pick an account, then try again.";
    case "rejected": return "The request was closed or rejected in Adena. Click Connect to try again.";
    case "unknown-network": return `Adena does not know ${chain.name} (${chain.id}). Update Adena to the latest version, then try again.`;
    case "wrong-network": return switchHint(chain);
    default: return res?.message?.trim() || "Adena returned an error. Reload the page and try again.";
  }
}

export function switchHint(chain: ChainInfo): string {
  return chain.isMainnet
    ? `Adena is not on ${chain.name}. In Adena open Settings > Change Network, turn Testnet Mode off, and choose Gno.land Mainnet (${chain.id}).`
    : `Adena is not on ${chain.name}. In Adena open Settings > Change Network, turn Testnet Mode on, and choose ${chain.name} (${chain.id}).`;
}

/** Waits for the extension to inject `window.adena`, which can happen a moment after the page loads. */
export async function waitForAdena(get: () => AdenaApi | undefined, timeoutMs = 2500, stepMs = 100): Promise<AdenaApi | null> {
  const start = Date.now();
  for (;;) {
    const found = get();
    if (found) return found;
    if (Date.now() - start >= timeoutMs) return null;
    await new Promise((r) => setTimeout(r, stepMs));
  }
}

/** The chain Adena is on right now, or null if it will not say. */
export async function currentChain(adena: AdenaApi): Promise<string | null> {
  const net = await safe(() => adena.GetNetwork());
  const id = (net as AdenaResponse<{ chainId?: string }>).data?.chainId;
  if (isGood(classify(net)) && id) return id;
  const acc = await safe(() => adena.GetAccount());
  return (acc as AdenaResponse<{ chainId?: string }>).data?.chainId ?? null;
}

/** Approves this site for the app's chain. Handles older Adena builds, already-approved sites and rejections. */
export async function establish(adena: AdenaApi, siteName: string, chain: ChainInfo): Promise<void> {
  let res = await safe(() => adena.AddEstablish(siteName, [chain.id]));
  let kind = classify(res);
  if (isGood(kind)) return;
  if (kind === "rejected" || kind === "locked") throw new AdenaError(kind, describe(kind, chain, res));

  if (kind === "unknown-network") {
    await safe(() => adena.AddNetwork({ chainId: chain.id, chainName: chain.name, rpcUrl: chain.rpcUrl }));
    res = await safe(() => adena.AddEstablish(siteName, [chain.id]));
    kind = classify(res);
    if (isGood(kind)) return;
  }

  // Older Adena builds only understand the site name: approve whatever chain is active, and let the switch step follow.
  res = await safe(() => adena.AddEstablish(siteName));
  kind = classify(res);
  if (isGood(kind)) return;
  throw new AdenaError(kind, describe(kind, chain, res));
}

/** Moves Adena to the app's chain and verifies it actually moved. */
export async function switchToChain(adena: AdenaApi, chain: ChainInfo): Promise<void> {
  let res = await safe(() => adena.SwitchNetwork(chain.id));
  let kind = classify(res);
  if (!isGood(kind) && !chain.isMainnet) {
    // Custom or testnet chain Adena may not have yet: add it, then switch. Mainnet is built in, so it is never re-added.
    await safe(() => adena.AddNetwork({ chainId: chain.id, chainName: chain.name, rpcUrl: chain.rpcUrl }));
    res = await safe(() => adena.SwitchNetwork(chain.id));
    kind = classify(res);
  }
  if (kind === "rejected") throw new AdenaError("rejected", "You declined the network switch in Adena.");
  if ((await currentChain(adena)) !== chain.id) throw new AdenaError("wrong-network", switchHint(chain));
}

export interface Session { address: string; chainId: string | null }

/** Silent read of the connected account. No pop-ups. */
export async function readSession(adena: AdenaApi): Promise<{ session: Session } | { kind: FailureKind; res: AdenaResponse }> {
  const res = await safe(() => adena.GetAccount());
  const kind = classify(res);
  const data = (res as AdenaResponse<{ address?: string; chainId?: string }>).data;
  if (isGood(kind) && data?.address) return { session: { address: data.address, chainId: data.chainId ?? null } };
  return { kind: kind === "ok" ? "no-account" : kind, res };
}

/**
 * The full connect flow: approve the app's chain, make sure Adena is on it, then read the account.
 * Throws AdenaError with a message that says what to do next.
 */
export async function connectWallet(adena: AdenaApi, siteName: string, chain: ChainInfo): Promise<Session> {
  await establish(adena, siteName, chain);
  let read = await readSession(adena);
  const chainNow = "session" in read ? (read.session.chainId ?? (await currentChain(adena))) : await currentChain(adena);
  if (chainNow && chainNow !== chain.id) {
    await switchToChain(adena, chain);
    await establish(adena, siteName, chain); // approval is per chain: make sure the new chain is approved too
    read = await readSession(adena);
  }
  if ("session" in read) return read.session;
  throw new AdenaError(read.kind, describe(read.kind, chain, read.res));
}

/**
 * Sends one transaction. Makes sure Adena is on the right chain first, and if Adena says the site is not approved
 * (error 1000), approves it once and retries once.
 */
export async function sendTransaction(
  adena: AdenaApi,
  siteName: string,
  chain: ChainInfo,
  request: { messages: unknown[]; gasFee?: number; gasWanted?: number },
): Promise<AdenaResponse<{ hash?: string }>> {
  const chainNow = await currentChain(adena);
  if (chainNow && chainNow !== chain.id) {
    await switchToChain(adena, chain);
    await establish(adena, siteName, chain);
  }
  let res = await safe(() => adena.DoContract(request));
  if (classify(res) === "not-connected") {
    await establish(adena, siteName, chain);
    res = await safe(() => adena.DoContract(request));
  }
  return res as AdenaResponse<{ hash?: string }>;
}
