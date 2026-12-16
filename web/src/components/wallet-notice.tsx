"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LoaderCircle, TriangleAlert, X } from "lucide-react";
import { NO_WALLET_HELP, useWallet } from "@/components/wallet-provider";
import { useToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { CHAIN_ID, FAUCET_URL, IS_MAINNET, NETWORK_LABEL, OWNER_ADDRESS } from "@/lib/config";
import { formatGnot } from "@/lib/format";

/**
 * A banner under the header that appears only when something is wrong with the wallet connection,
 * says what it is in plain words, and offers the fix. It is the one place users look when "it is not connecting".
 */
export function WalletNotice() {
  const { status, wrongNetwork, walletChain, problem, switchNetwork, signing, txError, clearTxError, balance, address } = useWallet();
  const toast = useToast();
  const slow = useAfter(signing, 6000);

  async function onSwitch() {
    try { await switchNetwork(); toast.push({ tone: "success", title: `Switched to ${NETWORK_LABEL}` }); }
    catch (e) { toast.push({ tone: "error", title: "Couldn’t switch network", description: e instanceof Error ? e.message : undefined }); }
  }

  if (signing) {
    return (
      <Banner tone="info" icon={<LoaderCircle className="size-4 shrink-0 animate-spin text-accent" aria-hidden />}>
        <span>
          <strong>Waiting for your signature in Adena.</strong>
          {slow && (
            <span className="mt-1 block text-xs text-subtle">
              No window? Click the Adena icon in your browser toolbar (it may be under the puzzle-piece menu). If it says a request is pending, approve or reject it, then try again.
            </span>
          )}
        </span>
      </Banner>
    );
  }
  if (txError) {
    return (
      <Banner>
        <span><strong>Transaction not sent.</strong> {txError}{address === OWNER_ADDRESS && /UNEXPECTED|NO_TYPE|invalid/i.test(txError) && <> <Link href="/debug/wallet" className="font-medium underline underline-offset-2">Run wallet diagnostics</Link></>}</span>
        <Button size="sm" variant="ghost" onClick={clearTxError} aria-label="Dismiss"><X className="size-4" aria-hidden /></Button>
      </Banner>
    );
  }
  if (status === "connected" && !wrongNetwork && balance !== null && balance < 100_000n) {
    return (
      <Banner>
        <span>
          <strong>This account has {formatGnot(balance, 4)} GNOT on {NETWORK_LABEL}.</strong> Every transaction needs a little GNOT for the network fee.
          {" "}Check that the account selected in Adena is the one that holds your GNOT
          {address ? <span className="mt-1 block break-all font-mono text-xs text-subtle">Connected: {address}</span> : null}
        </span>
        {!IS_MAINNET && FAUCET_URL && <Button size="sm" variant="secondary" onClick={() => window.open(FAUCET_URL, "_blank", "noopener")}>Get test GNOT</Button>}
      </Banner>
    );
  }
  if (status === "connected" && wrongNetwork) {
    return (
      <Banner>
        <span>
          <strong>Adena is on {walletChain}</strong>, but Clarity runs on <strong>{NETWORK_LABEL} ({CHAIN_ID})</strong>. Switch to continue.
          {problem && <span className="mt-1 block text-xs text-subtle">{problem}</span>}
        </span>
        <Button size="sm" onClick={onSwitch}>Switch to {NETWORK_LABEL}</Button>
      </Banner>
    );
  }
  if (problem && status !== "connecting" && status !== "connected") {
    return <Banner><span>{problem}</span></Banner>;
  }
  return null;
}

/** True once `on` has stayed true for `ms` milliseconds. */
function useAfter(on: boolean, ms: number): boolean {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!on) { setDone(false); return; }
    const t = setTimeout(() => setDone(true), ms);
    return () => clearTimeout(t);
  }, [on, ms]);
  return on && done;
}

function Banner({ children, tone = "warn", icon }: { children: React.ReactNode; tone?: "warn" | "info"; icon?: React.ReactNode }) {
  return (
    <div role="status" className={tone === "info" ? "border-b border-accent/30 bg-accent/10" : "border-b border-warn/30 bg-warn/10"}>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm sm:px-6">
        {icon ?? <TriangleAlert className="size-4 shrink-0 text-warn" aria-hidden />}
        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-3">{children}</div>
      </div>
    </div>
  );
}

/** Small helper text for connect buttons inside pages (trade panel, create form, portfolio). */
export function WalletHint() {
  const { status, problem } = useWallet();
  if (status === "unavailable") return <p className="mt-2 text-xs text-subtle">{NO_WALLET_HELP}</p>;
  if (problem && status === "disconnected") return <p role="status" className="mt-2 text-xs text-warn">{problem}</p>;
  return null;
}
