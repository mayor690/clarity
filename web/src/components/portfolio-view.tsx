"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Wallet } from "lucide-react";
import type { PortfolioItem } from "@/lib/types";
import { deriveState } from "@/lib/odds";
import { formatGnot } from "@/lib/format";
import { useWallet } from "@/components/wallet-provider";
import { useToast } from "@/components/toast";
import { WalletHint } from "@/components/wallet-notice";
import { useNowSec } from "@/components/countdown";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StateBadge } from "@/components/ui/badge";
import { EmptyState, ErrorState } from "@/components/states";

export function PortfolioView() {
  const wallet = useWallet();
  const toast = useToast();
  const now = useNowSec(30_000);
  const [items, setItems] = useState<PortfolioItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [claiming, setClaiming] = useState<number | null>(null);
  const [claimingAll, setClaimingAll] = useState(false);

  const load = useCallback(async () => {
    if (!wallet.address) return;
    setError(null);
    try {
      const res = await fetch(`/api/portfolio?addr=${wallet.address}`, { cache: "no-store" });
      if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Could not load positions.");
      setItems((await res.json()) as PortfolioItem[]);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load positions."); }
  }, [wallet.address]);

  useEffect(() => { setItems(null); void load(); }, [load]);

  async function claim(id: number, amount: string) {
    setClaiming(id);
    try {
      await wallet.call("Claim", [String(id)]);
      toast.push({ tone: "success", title: "Claim sent", description: `${formatGnot(amount)} GNOT is on its way.` });
      setTimeout(() => void load(), 1500);
    } catch (e) {
      toast.push({ tone: "error", title: "Claim failed", description: e instanceof Error ? e.message : undefined });
    } finally { setClaiming(null); }
  }

  async function claimAll(ids: number[], total: bigint) {
    setClaimingAll(true);
    try {
      await wallet.callMany(ids.map((id) => ({ fn: "Claim", args: [String(id)] })));
      toast.push({ tone: "success", title: `Claimed from ${ids.length} markets`, description: `${formatGnot(total)} GNOT is on its way, in one signature.` });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      // A cancelled signature is an answer, not a failure: stop. Anything else (for example a wallet that refuses
      // multi-message transactions) falls back to one claim at a time so the user is never stuck.
      if (/cancel/i.test(msg)) {
        toast.push({ tone: "error", title: "Claim cancelled", description: msg });
        setClaimingAll(false);
        return;
      }
      toast.push({ tone: "info", title: "Claiming one market at a time", description: "Your wallet will ask you to confirm each claim." });
      let done = 0;
      try {
        for (const id of ids) { await wallet.call("Claim", [String(id)]); done += 1; }
        toast.push({ tone: "success", title: `Claimed from ${done} markets` });
      } catch (err) {
        toast.push({ tone: "error", title: `Claimed ${done} of ${ids.length}`, description: err instanceof Error ? err.message : undefined });
      }
    } finally {
      setClaimingAll(false);
      setTimeout(() => void load(), 1500);
    }
  }

  if (wallet.status === "checking") return <ListSkeleton />;
  if (wallet.status !== "connected") {
    return (
      <EmptyState title="Connect your wallet" body="Your positions live on-chain. Connect Adena to see what you’ve staked and what you can claim."
        action={<div className="flex flex-col items-center"><Button loading={wallet.status === "connecting"} onClick={() => wallet.connect().catch((e: unknown) => toast.push({ tone: "error", title: "Couldn’t connect", description: e instanceof Error ? e.message : undefined }))}>
          <Wallet className="size-4" aria-hidden /> {wallet.status === "unavailable" ? "Adena not found: tap for help" : wallet.status === "connecting" ? "Approve in Adena" : "Connect wallet"}</Button><WalletHint /></div>} />
    );
  }
  if (error) return <ErrorState body={error} onRetry={() => void load()} />;
  if (items === null) return <ListSkeleton />;
  if (items.length === 0) return <EmptyState title="No positions yet" body="Stake on a market and it will show up here." action={<Button asChild><Link href="/">Browse markets</Link></Button>} />;

  const staked = items.reduce((a, i) => a + BigInt(i.position.yes) + BigInt(i.position.no), 0n);
  const claimable = items.reduce((a, i) => a + BigInt(i.position.claimable), 0n);

  const ready = items.filter(({ market, position }) => {
    const st = now === null ? market.state : deriveState(market, now);
    return !position.claimed && BigInt(position.claimable) > 0n && (st === "resolved" || st === "void");
  });
  const readyTotal = ready.reduce((a, i) => a + BigInt(i.position.claimable), 0n);

  return (
    <div className="space-y-6">
      {ready.length > 1 && (
        <Card className="flex flex-col gap-3 border-yes/30 bg-gradient-to-br from-yes/10 to-accent/5 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-[family-name:var(--font-display)] text-lg font-semibold">{ready.length} markets are ready to collect</p>
            <p className="text-sm text-subtle">Claim <span className="font-medium text-ink tabular">{formatGnot(readyTotal)} GNOT</span> from all of them with a single signature.</p>
          </div>
          <Button size="lg" loading={claimingAll} onClick={() => claimAll(ready.map((r) => r.market.id), readyTotal)}>Claim all</Button>
        </Card>
      )}
      <div className="grid grid-cols-2 gap-4">
        <Card className="p-5"><p className="text-xs text-faint">Total staked</p><p className="mt-1 font-[family-name:var(--font-display)] text-3xl font-semibold tabular">{formatGnot(staked)} <span className="text-base text-subtle">GNOT</span></p></Card>
        <Card className="p-5"><p className="text-xs text-faint">Claimable now</p><p className="mt-1 font-[family-name:var(--font-display)] text-3xl font-semibold tabular text-accent">{formatGnot(claimable)} <span className="text-base text-subtle">GNOT</span></p></Card>
      </div>
      <ul className="space-y-3">
        {items.map(({ market, position }) => {
          const state = now === null ? market.state : deriveState(market, now);
          const canClaim = BigInt(position.claimable) > 0n && (state === "resolved" || state === "void");
          return (
            <li key={market.id} className="rise">
              <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-2">
                  <StateBadge state={state} outcome={market.outcome} />
                  <Link href={`/markets/${market.id}`} className="block truncate text-base font-semibold hover:text-accent">{market.title}</Link>
                  <p className="text-sm text-subtle tabular">
                    <span className="text-yes">Yes {formatGnot(position.yes)}</span> · <span className="text-no">No {formatGnot(position.no)}</span> GNOT
                  </p>
                </div>
                {position.claimed ? <span className="text-sm font-medium text-yes">Claimed ✓</span>
                  : canClaim ? <Button loading={claiming === market.id} onClick={() => claim(market.id, position.claimable)}>{state === "void" ? "Refund" : "Claim"} {formatGnot(position.claimable)}</Button>
                  : <Button asChild variant="secondary"><Link href={`/markets/${market.id}`}>View</Link></Button>}
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-4" aria-busy>
      <div className="grid grid-cols-2 gap-4"><Skeleton className="h-24" /><Skeleton className="h-24" /></div>
      <Skeleton className="h-28" /><Skeleton className="h-28" />
    </div>
  );
}
