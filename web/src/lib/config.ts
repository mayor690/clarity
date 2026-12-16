// Public, non-secret configuration. Safe to import from client components.
export const REALM_PATH = process.env.NEXT_PUBLIC_REALM_PATH ?? "gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity";
/** The account that owns this deployment: the realm path is namespaced by the deployer's address. */
export const OWNER_ADDRESS: string = /\/r\/(g1[a-z0-9]{38})\//.exec(REALM_PATH)?.[1] ?? "";
export const CHAIN_ID = process.env.NEXT_PUBLIC_CHAIN_ID ?? "onyx-1";

/** True on Gno.land mainnet (gnoland-1): real GNOT, no faucet. Every other chain is treated as a testnet. */
export const IS_MAINNET = CHAIN_ID === "gnoland-1";
/** Short, human name of the network, shown in the header, footer and wallet prompts. */
export const NETWORK_LABEL = IS_MAINNET ? "Mainnet" : CHAIN_ID === "onyx-1" ? "Onyx testnet" : CHAIN_ID;

export const GNOWEB_URL = process.env.NEXT_PUBLIC_GNOWEB_URL ?? (IS_MAINNET ? "https://gno.land" : "https://onyx.testnets.gno.land");
/** Empty on mainnet: there is no faucet. */
export const FAUCET_URL = process.env.NEXT_PUBLIC_FAUCET_URL ?? (IS_MAINNET ? "" : "https://onyx.testnets.gno.land/faucet");

/**
 * Transaction limits, in ugnot and gas units. The fee is one flat amount that is charged in full, so it is kept close to
 * the network's minimum price (1 ugnot per 1,000 gas): 15M gas wanted needs at least 15,000 ugnot, and 30,000 leaves 2x headroom.
 */

/** Link to the realm (or a sub-path) on gnoweb, so anyone can read the rules on-chain. */
export function gnowebUrl(subpath = ""): string {
  const path = REALM_PATH.replace(/^gno\.land/, "");
  return `${GNOWEB_URL}${path}${subpath}`;
}

export function gnowebSourceUrl(): string {
  return `${gnowebUrl()}$source`;
}

/** Public RPC handed to the wallet when it needs to add the network (the wallet, not the app, talks to the node). */
export const WALLET_RPC_URL = process.env.NEXT_PUBLIC_WALLET_RPC_URL ?? (IS_MAINNET ? "https://rpc.gno.land:443" : "https://rpc.onyx.testnets.gno.land:443");
export const CHAIN_NAME = process.env.NEXT_PUBLIC_CHAIN_NAME ?? (IS_MAINNET ? "Gno.land" : "Gno.land Onyx Testnet");

/** Absolute origin of this deployment, for social-card metadata. */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (!explicit) return "http://localhost:3000";
  return explicit.startsWith("http") ? explicit : `https://${explicit}`;
}
