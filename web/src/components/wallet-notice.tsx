"use client";

import { TriangleAlert } from "lucide-react";
import { NO_WALLET_HELP, useWallet } from "@/components/wallet-provider";
import { useToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { CHAIN_ID, NETWORK_LABEL } from "@/lib/config";

/**
 * A banner under the header that appears only when something is wrong with the wallet connection,
 * says what it is in plain words, and offers the fix. It is the one place users look when "it is not connecting".
 */
export function WalletNotice() {
  const { status, wrongNetwork, walletChain, problem, switchNetwork } = useWallet();
  const toast = useToast();

  async function onSwitch() {
    try { await switchNetwork(); toast.push({ tone: "success", title: `Switched to ${NETWORK_LABEL}` }); }
    catch (e) { toast.push({ tone: "error", title: "Couldn’t switch network", description: e instanceof Error ? e.message : undefined }); }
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

function Banner({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" className="border-b border-warn/30 bg-warn/10">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm sm:px-6">
        <TriangleAlert className="size-4 shrink-0 text-warn" aria-hidden />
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
