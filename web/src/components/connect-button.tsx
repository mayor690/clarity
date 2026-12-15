"use client";

import { useState } from "react";
import { LogOut, TriangleAlert, Wallet } from "lucide-react";
import { useWallet } from "@/components/wallet-provider";
import { useToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { shortAddr } from "@/lib/format";
import { NETWORK_LABEL } from "@/lib/config";

export function ConnectButton() {
  const { status, address, wrongNetwork, switchNetwork, connect, disconnect } = useWallet();
  const toast = useToast();
  const [open, setOpen] = useState(false);

  async function onConnect() {
    try { await connect(); toast.push({ tone: "success", title: "Wallet connected" }); }
    catch (e) { toast.push({ tone: "error", title: "Couldn’t connect", description: e instanceof Error ? e.message : undefined }); }
  }

  if (status === "checking") return <div className="skeleton h-9 w-28 rounded-xl" aria-label="Checking wallet" />;

  if (status === "connected" && address) {
    return (
      <div className="flex items-center gap-2">
        {wrongNetwork && (
          <Button variant="secondary" size="sm" onClick={() => switchNetwork().catch((e: unknown) => toast.push({ tone: "error", title: "Wrong network", description: e instanceof Error ? e.message : undefined }))}>
            <TriangleAlert className="size-4 text-warn" aria-hidden /> Switch to {NETWORK_LABEL}
          </Button>
        )}
        <div className="relative">
        <Button variant="secondary" size="sm" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu">
          <span className="size-2 rounded-full bg-yes" aria-hidden />
          <span className="font-mono text-xs">{shortAddr(address)}</span>
        </Button>
        {open && (
          <div role="menu" className="pop absolute right-0 z-40 mt-2 w-44 rounded-xl border border-line-strong bg-elevated p-1 shadow-card">
            <button role="menuitem" onClick={() => { disconnect(); setOpen(false); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-subtle transition hover:bg-surface hover:text-ink">
              <LogOut className="size-4" aria-hidden /> Disconnect
            </button>
          </div>
        )}
        </div>
      </div>
    );
  }

  if (status === "unavailable") {
    return (
      <Button asChild variant="secondary" size="sm">
        <a href="https://www.adena.app/" target="_blank" rel="noreferrer"><Wallet className="size-4" aria-hidden /> Get Adena</a>
      </Button>
    );
  }

  return (
    <Button size="sm" onClick={onConnect} loading={status === "connecting"}>
      {status !== "connecting" && <Wallet className="size-4" aria-hidden />} Connect
    </Button>
  );
}
