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
