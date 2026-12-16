"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, LogOut, RefreshCw, TriangleAlert, Wallet } from "lucide-react";
import { NO_WALLET_HELP, useWallet } from "@/components/wallet-provider";
import { useToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { shortAddr } from "@/lib/format";
import { CHAIN_ID, NETWORK_LABEL } from "@/lib/config";
import { formatGnot } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Closes a popover on outside click or Escape. */
function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) close(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open, close]);
  return ref;
}

export function ConnectButton() {
  const { status, address, walletChain, wrongNetwork, balance, switchNetwork, connect, disconnect, refresh } = useWallet();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));

  async function onConnect() {
    try { await connect(); toast.push({ tone: "success", title: "Wallet connected", description: `Adena is on ${NETWORK_LABEL}.` }); }
    catch (e) { toast.push({ tone: "error", title: "Couldn’t connect", description: e instanceof Error ? e.message : undefined }); }
  }

  async function onSwitch() {
    try { await switchNetwork(); toast.push({ tone: "success", title: `Switched to ${NETWORK_LABEL}` }); }
    catch (e) { toast.push({ tone: "error", title: "Couldn’t switch network", description: e instanceof Error ? e.message : undefined }); }
  }

  async function copy() {
    if (!address) return;
    try { await navigator.clipboard.writeText(address); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* clipboard blocked */ }
  }

  if (status === "checking") return <div className="skeleton h-11 w-28 rounded-xl sm:h-9" aria-label="Looking for your wallet" />;

  if (status === "connected" && address) {
    return (
      <div className="flex items-center gap-2">
        {wrongNetwork && (
          <Button variant="secondary" size="sm" onClick={onSwitch}>
            <TriangleAlert className="size-4 text-warn" aria-hidden /> Switch to {NETWORK_LABEL}
          </Button>
        )}
        <div className="relative" ref={ref}>
          <Button variant="secondary" size="sm" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu">
            <span className={cn("size-2 rounded-full", wrongNetwork ? "bg-warn" : "bg-yes")} aria-hidden />
            <span className="font-mono text-xs">{shortAddr(address)}</span>
            <span className="sr-only">{wrongNetwork ? "Wallet is on the wrong network" : "Wallet connected"}</span>
          </Button>
          {open && (
            <div role="menu" className="pop absolute right-0 z-40 mt-2 w-72 rounded-xl border border-line-strong bg-elevated p-2 shadow-card">
              <div className="px-3 py-2">
                <p className="text-xs text-faint">Account</p>
                <p className="mt-0.5 break-all font-mono text-xs">{address}</p>
              </div>
              <div className="mx-3 my-1 flex items-center justify-between rounded-lg bg-surface px-3 py-2 text-xs">
                <span className="text-faint">Adena network</span>
                <span className={cn("font-medium", wrongNetwork ? "text-warn" : "text-yes")}>{walletChain ?? "unknown"}{wrongNetwork ? ` (needs ${CHAIN_ID})` : " ✓"}</span>
              </div>
              <div className="mx-3 mb-1 flex items-center justify-between rounded-lg bg-surface px-3 py-2 text-xs">
                <span className="text-faint">Balance on {NETWORK_LABEL}</span>
                <span className={cn("font-medium tabular-nums", balance !== null && balance < 100_000n ? "text-warn" : "text-ink")}>{balance === null ? "…" : `${formatGnot(balance, 4)} GNOT`}</span>
              </div>
              <MenuItem onClick={copy} icon={copied ? <Check className="size-4 text-yes" aria-hidden /> : <Copy className="size-4" aria-hidden />}>{copied ? "Copied" : "Copy address"}</MenuItem>
              {wrongNetwork && <MenuItem onClick={() => { setOpen(false); void onSwitch(); }} icon={<TriangleAlert className="size-4 text-warn" aria-hidden />}>Switch to {NETWORK_LABEL}</MenuItem>}
              <MenuItem onClick={() => { void refresh(); }} icon={<RefreshCw className="size-4" aria-hidden />}>Refresh from Adena</MenuItem>
              <MenuItem onClick={() => { disconnect(); setOpen(false); }} icon={<LogOut className="size-4" aria-hidden />}>Disconnect</MenuItem>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (status === "unavailable") {
    return (
      <div className="relative" ref={ref}>
        <Button variant="secondary" size="sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <Wallet className="size-4" aria-hidden /> Get Adena
        </Button>
        {open && (
          <div className="pop absolute right-0 z-40 mt-2 w-72 rounded-xl border border-line-strong bg-elevated p-4 text-sm shadow-card">
            <p className="text-subtle">{NO_WALLET_HELP}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button asChild size="sm"><a href="https://www.adena.app/" target="_blank" rel="noopener noreferrer">Get Adena</a></Button>
              <Button size="sm" variant="ghost" onClick={() => window.location.reload()}>I installed it, reload</Button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <Button size="sm" onClick={onConnect} loading={status === "connecting"}>
      {status !== "connecting" && <Wallet className="size-4" aria-hidden />} {status === "connecting" ? "Approve in Adena" : "Connect"}
    </Button>
  );
}

function MenuItem({ onClick, icon, children }: { onClick: () => void; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <button role="menuitem" onClick={onClick} className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-subtle transition hover:bg-surface hover:text-ink sm:min-h-0">
      {icon} {children}
    </button>
  );
}
