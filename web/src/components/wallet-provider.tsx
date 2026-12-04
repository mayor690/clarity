"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { CHAIN_ID, CHAIN_NAME, GAS_FEE, GAS_WANTED, REALM_PATH, WALLET_RPC_URL } from "@/lib/config";

interface AdenaResponse<T = unknown> {
  code?: number;
  status?: string;
  message?: string;
  data?: T;
}
interface AdenaApi {
  AddEstablish(name: string): Promise<AdenaResponse>;
  GetAccount(): Promise<AdenaResponse<{ address: string }>>;
  GetNetwork(): Promise<AdenaResponse<{ chainId: string }>>;
  SwitchNetwork(chainId: string): Promise<AdenaResponse>;
  AddNetwork(network: { chainId: string; chainName: string; rpcUrl: string }): Promise<AdenaResponse>;
  DoContract(req: { messages: unknown[]; gasFee: number; gasWanted: number; memo?: string }): Promise<AdenaResponse<{ hash?: string }>>;
}
declare global {
  interface Window { adena?: AdenaApi }
}

type WalletStatus = "checking" | "unavailable" | "disconnected" | "connecting" | "connected";

interface WalletApi {
  status: WalletStatus;
  address: string | null;
  /** True when the wallet is on a different chain than the realm. Cleared after a successful switch. */
  wrongNetwork: boolean;
  /** Asks the wallet to switch to the realm's chain, adding it first if needed. */
  switchNetwork: () => Promise<void>;
  connect: () => Promise<void>;
  disconnect: () => void;
  /** Calls a realm function. `sendUgnot` attaches coins. Throws Error with a readable message. */
  call: (fn: string, args: string[], sendUgnot?: bigint) => Promise<{ hash?: string }>;
  /** Sends several realm calls in ONE wallet signature. Gas scales with the number of calls. */
  callMany: (calls: { fn: string; args: string[] }[]) => Promise<{ hash?: string }>;
}

const WalletContext = createContext<WalletApi | null>(null);
const STORAGE_KEY = "clarity:wallet-connected";

export function useWallet(): WalletApi {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used within WalletProvider");
  return ctx;
}

function failed(res: AdenaResponse): boolean {
  return res.status === "failure" || (typeof res.code === "number" && res.code !== 0);
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<WalletStatus>("checking");
  const [address, setAddress] = useState<string | null>(null);
  const [wrongNetwork, setWrongNetwork] = useState(false);

  const readAccount = useCallback(async (): Promise<string | null> => {
    const res = await window.adena?.GetAccount();
    return res && !failed(res) && res.data?.address ? res.data.address : null;
  }, []);

  const isOnRealmChain = useCallback(async (): Promise<boolean> => {
    try {
      const res = await window.adena?.GetNetwork();
      if (!res || failed(res) || !res.data?.chainId) return true; // can't tell: don't block
      return res.data.chainId === CHAIN_ID;
    } catch { return true; }
  }, []);

  const switchNetwork = useCallback(async () => {
    const adena = window.adena;
    if (!adena) throw new Error("Adena wallet not found. Install the extension and reload.");
    const first = await adena.SwitchNetwork(CHAIN_ID).catch(() => null);
    if (!first || failed(first)) {
      // Not in the wallet yet (or the switch was refused): offer to add it, then switch.
      await adena.AddNetwork({ chainId: CHAIN_ID, chainName: CHAIN_NAME, rpcUrl: WALLET_RPC_URL }).catch(() => undefined);
      await adena.SwitchNetwork(CHAIN_ID).catch(() => undefined);
    }
    const ok = await isOnRealmChain();
    setWrongNetwork(!ok);
    if (!ok) throw new Error(`Switch Adena to ${CHAIN_NAME} (${CHAIN_ID}) to continue.`);
  }, [isOnRealmChain]);

  // Re-check the chain whenever the tab regains focus (users switch networks inside the extension).
  useEffect(() => {
    if (status !== "connected") return;
    const check = () => { void isOnRealmChain().then((ok) => setWrongNetwork(!ok)); };
    check();
    window.addEventListener("focus", check);
    return () => window.removeEventListener("focus", check);
  }, [status, isOnRealmChain]);

  // Detect the extension (it may inject after first paint) and restore a prior session.
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      if (cancelled) return;
      if (!window.adena) return setStatus("unavailable");
      if (localStorage.getItem(STORAGE_KEY) === "1") {
        try {
          const addr = await readAccount();
          if (!cancelled && addr) { setAddress(addr); return setStatus("connected"); }
        } catch { /* fall through to disconnected */ }
      }
      if (!cancelled) setStatus("disconnected");
    }, 400);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [readAccount]);

  const connect = useCallback(async () => {
    if (!window.adena) { setStatus("unavailable"); throw new Error("Adena wallet not found. Install the extension and reload."); }
    setStatus("connecting");
    try {
      // Establishing can "fail" when the site is already trusted; reading the account is the real check.
      await window.adena.AddEstablish("Clarity").catch(() => undefined);
      const addr = await readAccount();
      if (!addr) throw new Error("Could not read your account. Unlock Adena and try again.");
      setAddress(addr);
      setStatus("connected");
      localStorage.setItem(STORAGE_KEY, "1");
    } catch (e) {
      setStatus("disconnected");
      throw e instanceof Error ? e : new Error("Connection failed.");
    }
  }, [readAccount]);

  const disconnect = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setAddress(null);
    setWrongNetwork(false);
    setStatus("disconnected");
  }, []);

  const send = useCallback(async (calls: { fn: string; args: string[]; sendUgnot?: bigint }[]) => {
    if (!window.adena || !address) throw new Error("Connect your wallet first.");
    if (!(await isOnRealmChain())) await switchNetwork();
    const res = await window.adena.DoContract({
      messages: calls.map((c) => ({
        type: "/vm.m_call",
        value: {
          caller: address,
          send: c.sendUgnot && c.sendUgnot > 0n ? `${c.sendUgnot}ugnot` : "",
          pkg_path: REALM_PATH,
          func: c.fn,
          args: c.args,
        },
      })),
      gasFee: GAS_FEE * calls.length,
      gasWanted: GAS_WANTED * calls.length,
    });
    if (failed(res)) throw new Error(friendlyError(res.message));
    return { hash: res.data?.hash };
  }, [address, isOnRealmChain, switchNetwork]);

  const call = useCallback<WalletApi["call"]>((fn, args, sendUgnot) => send([{ fn, args, sendUgnot }]), [send]);
  const callMany = useCallback<WalletApi["callMany"]>((calls) => send(calls), [send]);

  const value = useMemo<WalletApi>(() => ({ status, address, wrongNetwork, switchNetwork, connect, disconnect, call, callMany }), [status, address, wrongNetwork, switchNetwork, connect, disconnect, call, callMany]);
  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

/** Turns raw chain/wallet errors into something a human can act on. */
export function friendlyError(message?: string): string {
  const m = message ?? "";
  if (/reject|denied|cancel/i.test(m)) return "You cancelled the transaction in your wallet.";
  if (/insufficient/i.test(m)) return "Not enough GNOT to cover this stake and the network fee.";
  if (/minimum stake/i.test(m)) return "The minimum stake is 1 GNOT.";
  if (/not open/i.test(m)) return "This market is no longer open for trading.";
  if (/only the resolver/i.test(m)) return "Only the designated resolver can resolve this market.";
  if (/not awaiting/i.test(m)) return "This market can’t be resolved right now.";
  if (/nothing to claim/i.test(m)) return "There is nothing to claim for this account.";
  if (/not settled/i.test(m)) return "This market hasn’t settled yet.";
  if (/market not found/i.test(m)) return "That market doesn’t exist.";
  if (/directly by a user/i.test(m)) return "Trades must be sent straight from your wallet.";
  if (/attach ugnot only/i.test(m)) return "Only GNOT can be staked.";
  if (/out of gas/i.test(m)) return "The transaction ran out of gas. Try again with a higher gas limit.";
  return m || "The transaction failed.";
}
