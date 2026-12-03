"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { GAS_FEE, GAS_WANTED, REALM_PATH } from "@/lib/config";

interface AdenaResponse<T = unknown> {
  code?: number;
  status?: string;
  message?: string;
  data?: T;
}
interface AdenaApi {
  AddEstablish(name: string): Promise<AdenaResponse>;
  GetAccount(): Promise<AdenaResponse<{ address: string }>>;
  DoContract(req: { messages: unknown[]; gasFee: number; gasWanted: number; memo?: string }): Promise<AdenaResponse<{ hash?: string }>>;
}
declare global {
  interface Window { adena?: AdenaApi }
}

type WalletStatus = "checking" | "unavailable" | "disconnected" | "connecting" | "connected";

interface WalletApi {
  status: WalletStatus;
  address: string | null;
  connect: () => Promise<void>;
  disconnect: () => void;
  /** Calls a realm function. `sendUgnot` attaches coins. Throws Error with a readable message. */
  call: (fn: string, args: string[], sendUgnot?: bigint) => Promise<{ hash?: string }>;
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

  const readAccount = useCallback(async (): Promise<string | null> => {
    const res = await window.adena?.GetAccount();
    return res && !failed(res) && res.data?.address ? res.data.address : null;
  }, []);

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
    setStatus("disconnected");
  }, []);

  const call = useCallback<WalletApi["call"]>(async (fn, args, sendUgnot) => {
    if (!window.adena || !address) throw new Error("Connect your wallet first.");
    const res = await window.adena.DoContract({
      messages: [{
        type: "/vm.m_call",
        value: {
          caller: address,
          send: sendUgnot && sendUgnot > 0n ? `${sendUgnot}ugnot` : "",
          pkg_path: REALM_PATH,
          func: fn,
          args,
        },
      }],
      gasFee: GAS_FEE,
      gasWanted: GAS_WANTED,
    });
    if (failed(res)) throw new Error(friendlyError(res.message));
    return { hash: res.data?.hash };
  }, [address]);

  const value = useMemo<WalletApi>(() => ({ status, address, connect, disconnect, call }), [status, address, connect, disconnect, call]);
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
  if (/out of gas/i.test(m)) return "The transaction ran out of gas. Try again with a higher gas limit.";
  return m || "The transaction failed.";
}
