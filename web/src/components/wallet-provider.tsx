"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CHAIN_ID, CHAIN_NAME, IS_MAINNET, REALM_PATH, WALLET_RPC_URL } from "@/lib/config";
import {
  AdenaError, chainDetail, classify, connectWallet, currentChain, describe, establish, isGood, readSession, sendTransaction, switchToChain, waitForAdena,
  type AdenaApi, type ChainInfo,
} from "@/lib/adena";

declare global {
  interface Window { adena?: AdenaApi }
}

type WalletStatus = "checking" | "unavailable" | "disconnected" | "connecting" | "connected";

export const NO_WALLET_HELP = "Adena was not found. On a computer, install the Adena extension and reload this page. On a phone, open this page inside the Adena app's browser.";

interface WalletApi {
  status: WalletStatus;
  address: string | null;
  /** The chain Adena is on right now (null when unknown). */
  walletChain: string | null;
  /** True when Adena is on a different chain than this app. */
  wrongNetwork: boolean;
  /** The latest connection problem in plain words, or null. Cleared after a successful connect or switch. */
  problem: string | null;
  /** Spendable GNOT of the connected account on this app's chain, in ugnot (null until known). */
  balance: bigint | null;
  /** True while a transaction request is open in Adena and waiting for the user. */
  signing: boolean;
  /** Why the last transaction was not sent (a cancel is not an error), or null. */
  txError: string | null;
  clearTxError: () => void;
  /** Moves Adena to this app's chain, approves the site there, and refreshes. Throws a readable error. */
  switchNetwork: () => Promise<void>;
  connect: () => Promise<void>;
  disconnect: () => void;
  /** Re-reads the account and network from Adena without any pop-up. */
  refresh: () => Promise<void>;
  /** Calls a realm function. `sendUgnot` attaches coins. Throws Error with a readable message. */
  call: (fn: string, args: string[], sendUgnot?: bigint) => Promise<{ hash?: string }>;
  /** Sends several realm calls in ONE wallet signature. Adena prices the gas. */
  callMany: (calls: { fn: string; args: string[] }[]) => Promise<{ hash?: string }>;
}

const WalletContext = createContext<WalletApi | null>(null);
const STORAGE_KEY = "clarity:wallet-connected";
const SITE_NAME = "Clarity";
const CHAIN: ChainInfo = { id: CHAIN_ID, name: CHAIN_NAME, rpcUrl: WALLET_RPC_URL, isMainnet: IS_MAINNET };

export function useWallet(): WalletApi {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used within WalletProvider");
  return ctx;
}

const remember = (on: boolean) => { try { if (on) localStorage.setItem(STORAGE_KEY, "1"); else localStorage.removeItem(STORAGE_KEY); } catch { /* private mode */ } };
const remembered = () => { try { return localStorage.getItem(STORAGE_KEY) === "1"; } catch { return false; } };

export function WalletProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<WalletStatus>("checking");
  const [address, setAddress] = useState<string | null>(null);
  const [walletChain, setWalletChain] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [signing, setSigning] = useState(false);
  const [balance, setBalance] = useState<bigint | null>(null);
  const [txError, setTxError] = useState<string | null>(null);
  const subscribed = useRef(false);

  /** Silent read: updates address and chain, and notices when the site is no longer approved. */
  const loadBalance = useCallback(async (addr: string) => {
    try {
      const r = await fetch(`/api/balance?addr=${addr}`, { cache: "no-store" });
      if (!r.ok) return;
      const j = (await r.json()) as { ugnot?: string };
      if (j.ugnot !== undefined) setBalance(BigInt(j.ugnot));
    } catch { /* the balance is a convenience; ignore network hiccups */ }
  }, []);
  useEffect(() => {
    if (!address) { setBalance(null); return; }
    void loadBalance(address);
  }, [address, loadBalance]);

  const refresh = useCallback(async () => {
    const adena = window.adena;
    if (!adena) return;
    const r = await readSession(adena);
    if ("session" in r) {
      setAddress(r.session.address);
      setWalletChain(r.session.chainId ?? (await currentChain(adena)));
      setStatus("connected");
    } else if (r.kind === "not-connected" || r.kind === "locked" || r.kind === "no-account") {
      setAddress(null);
      setWalletChain(null);
      setStatus((s) => (s === "connected" ? "disconnected" : s));
      if (r.kind === "locked") setProblem("Adena is locked. Unlock it, then click Connect.");
    }
  }, []);

  // Detect the extension (it can inject a moment after the page loads), restore a prior session, and follow wallet changes.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const adena = await waitForAdena(() => window.adena, 1500);
      if (cancelled) return;
      if (!adena) { setStatus("unavailable"); return; }
      if (!subscribed.current) {
        subscribed.current = true;
        // Newer Adena builds announce account and network changes. Older ones do not, so focus below is the fallback.
        try { adena.On?.("changedAccount", () => { void refresh(); }); } catch { /* not supported */ }
        try { adena.On?.("changedNetwork", () => { void refresh(); }); } catch { /* not supported */ }
      }
      if (remembered()) await refresh();
      if (!cancelled) setStatus((s) => (s === "checking" ? "disconnected" : s));
    })();
    return () => { cancelled = true; };
  }, [refresh]);

  // Users change networks and accounts inside the extension: re-check whenever this tab regains focus.
  useEffect(() => {
    if (status !== "connected") return;
    const onFocus = () => { void refresh(); };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => { window.removeEventListener("focus", onFocus); document.removeEventListener("visibilitychange", onFocus); };
  }, [status, refresh]);

  const connect = useCallback(async () => {
    const adena = await waitForAdena(() => window.adena, 1500);
    if (!adena) { setStatus("unavailable"); setProblem(NO_WALLET_HELP); throw new Error(NO_WALLET_HELP); }
    setStatus("connecting");
    setProblem(null);
    try {
      const session = await connectWallet(adena, SITE_NAME, CHAIN);
      setAddress(session.address);
      setWalletChain(session.chainId);
      setStatus("connected");
      remember(true);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Connection failed.";
      setProblem(message);
      // Connected but on the wrong network: show the account and the switch button instead of looking disconnected.
      if (e instanceof AdenaError && e.kind === "wrong-network") {
        const r = await readSession(adena);
        if ("session" in r) {
          setAddress(r.session.address);
          setWalletChain(r.session.chainId ?? (await currentChain(adena)));
          setStatus("connected");
          remember(true);
          throw e;
        }
      }
      setStatus("disconnected");
      throw e instanceof Error ? e : new Error(message);
    }
  }, []);

  const switchNetwork = useCallback(async () => {
    const adena = window.adena;
    if (!adena) { setProblem(NO_WALLET_HELP); throw new Error(NO_WALLET_HELP); }
    try {
      await switchToChain(adena, CHAIN);
      await establish(adena, SITE_NAME, CHAIN); // approval is per chain
      await refresh();
      setProblem(null);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Could not switch network.";
      setProblem(message);
      await refresh();
      throw e instanceof Error ? e : new Error(message);
    }
  }, [refresh]);

  const disconnect = useCallback(() => {
    remember(false);
    setAddress(null);
    setWalletChain(null);
    setProblem(null);
    setStatus("disconnected");
  }, []);

  const send = useCallback(async (calls: { fn: string; args: string[]; sendUgnot?: bigint }[]) => {
    const adena = window.adena;
    if (!adena || !address) throw new Error("Connect your wallet first.");
    setTxError(null);
    setSigning(true);
    try {
      // Gas and fee are chosen and shown by Adena itself; DoContract takes only the messages.
      const res = await sendTransaction(adena, SITE_NAME, CHAIN, {
        messages: calls.map((c) => ({
          type: "/vm.m_call",
          value: {
            caller: address,
            send: c.sendUgnot && c.sendUgnot > 0n ? `${c.sendUgnot}ugnot` : "",
            pkg_path: REALM_PATH,
            func: c.fn,
            args: c.args,
            max_deposit: "",
          },
        })),
      });
      const kind = classify(res);
      // Only a clean success counts. "already connected" and friends are not a sent transaction.
      if (kind !== "ok") {
        console.error("[clarity] Adena did not send the transaction", res);
        const base = kind === "failed" ? friendlyError(chainDetail(res) || res.message) : kind === "rejected" ? "You cancelled the transaction in Adena." : describe(kind, CHAIN, res);
        // Keep the technical reference for kinds that are not self-explanatory, so a screenshot is enough to diagnose.
        const message = kind === "other" || kind === "failed" || kind === "invalid" ? `${base} [${res.type ?? "NO_TYPE"} ${res.code ?? ""}${chainDetail(res) && chainDetail(res) !== base ? `: ${chainDetail(res).slice(0, 200)}` : ""}]`.replace(" ]", "]") : base;
        if (kind !== "rejected") setTxError(message);
        throw new Error(message);
      }
      void loadBalance(address);
      return { hash: res.data?.hash };
    } finally {
      setSigning(false);
    }
  }, [address, loadBalance]);

  const call = useCallback<WalletApi["call"]>((fn, args, sendUgnot) => send([{ fn, args, sendUgnot }]), [send]);
  const callMany = useCallback<WalletApi["callMany"]>((calls) => send(calls), [send]);

  const wrongNetwork = status === "connected" && walletChain !== null && walletChain !== CHAIN_ID;
  const value = useMemo<WalletApi>(
    () => ({ status, address, walletChain, wrongNetwork, problem, balance, signing, txError, clearTxError: () => setTxError(null), switchNetwork, connect, disconnect, refresh, call, callMany }),
    [status, address, walletChain, wrongNetwork, problem, balance, signing, txError, switchNetwork, connect, disconnect, refresh, call, callMany],
  );
  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

/** Turns raw chain/wallet errors into something a human can act on. */
export function friendlyError(message?: string): string {
  const m = message ?? "";
  if (/reject|denied|cancel/i.test(m)) return "You cancelled the transaction in your wallet.";
  if (/insufficient fees?/i.test(m)) return "The network fee was too low for current network demand. Open the request again and let Adena set a higher fee.";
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
  if (/out of gas/i.test(m)) return "The transaction ran out of gas. Open the request again and let Adena set a higher gas limit.";
  return m || "The transaction failed.";
}
