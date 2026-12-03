// Public, non-secret configuration. Safe to import from client components.
export const REALM_PATH = process.env.NEXT_PUBLIC_REALM_PATH ?? "gno.land/r/YOUR_NS/clarity";
export const CHAIN_ID = process.env.NEXT_PUBLIC_CHAIN_ID ?? "onyx-1";
export const GNOWEB_URL = process.env.NEXT_PUBLIC_GNOWEB_URL ?? "https://onyx.testnets.gno.land";
export const FAUCET_URL = process.env.NEXT_PUBLIC_FAUCET_URL ?? "https://onyx.testnets.gno.land/faucet";
export const GAS_FEE = Number(process.env.NEXT_PUBLIC_GAS_FEE ?? "1000000");
export const GAS_WANTED = Number(process.env.NEXT_PUBLIC_GAS_WANTED ?? "20000000");

/** Link to the realm (or a sub-path) on gnoweb, so anyone can read the rules on-chain. */
export function gnowebUrl(subpath = ""): string {
  const path = REALM_PATH.replace(/^gno\.land/, "");
  return `${GNOWEB_URL}${path}${subpath}`;
}

export function gnowebSourceUrl(): string {
  return `${gnowebUrl()}$source`;
}

/** Public RPC handed to the wallet when it needs to add the network (the wallet, not the app, talks to the node). */
export const WALLET_RPC_URL = process.env.NEXT_PUBLIC_WALLET_RPC_URL ?? "https://rpc.onyx.testnets.gno.land:443";
export const CHAIN_NAME = process.env.NEXT_PUBLIC_CHAIN_NAME ?? "Gno.land Onyx Testnet";

/** Absolute origin of this deployment, for social-card metadata. */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (!explicit) return "http://localhost:3000";
  return explicit.startsWith("http") ? explicit : `https://${explicit}`;
}
