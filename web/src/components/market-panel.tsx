"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, Gavel, Hourglass, RotateCcw, Trophy, Wallet } from "lucide-react";
import type { Market, Position, Side } from "@/lib/types";
import { deriveState, estimatePayout, oddsAfter } from "@/lib/odds";
import { formatDateTime, formatGnot, formatPct, formatRemaining, parseGnot } from "@/lib/format";
import { LIMITS } from "@/lib/limits";
import { FAUCET_URL, IS_MAINNET } from "@/lib/config";
import { useWallet, friendlyError } from "@/components/wallet-provider";
import { Burst } from "@/components/burst";
import { WalletHint } from "@/components/wallet-notice";
import { OddsBar } from "@/components/odds-bar";
import { useToast } from "@/components/toast";
import { useNowSec } from "@/components/countdown";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Right-hand column of the market page: always shows what the visitor can do *right now*. */
export function MarketPanel({ market }: { market: Market }) {
  const router = useRouter();
  const wallet = useWallet();
  const now = useNowSec();
  const state = now === null ? market.state : deriveState(market, now);

  const [position, setPosition] = useState<Position | null>(null);
  const [posLoading, setPosLoading] = useState(false);

  const loadPosition = useCallback(async () => {
    if (!wallet.address) { setPosition(null); return; }
    setPosLoading(true);
    try {
      const res = await fetch(`/api/position?id=${market.id}&addr=${wallet.address}`, { cache: "no-store" });
      setPosition(res.ok ? ((await res.json()) as Position | null) : null);
    } catch { setPosition(null); }
    finally { setPosLoading(false); }
  }, [wallet.address, market.id]);

  useEffect(() => { void loadPosition(); }, [loadPosition]);

  const refresh = useCallback(() => { router.refresh(); void loadPosition(); }, [router, loadPosition]);

  return (
    <div className="space-y-4">
      {state === "open" && <TradePanel market={market} onDone={refresh} />}
      {state === "awaiting" && <AwaitingPanel market={market} onDone={refresh} />}
      {(state === "resolved" || state === "void") && <SettledPanel market={market} state={state} position={position} loading={posLoading} onDone={refresh} />}
      {wallet.status === "connected" && <PositionCard loading={posLoading} position={position} />}
    </div>
  );
}

/* ───────────────────────── Trade ───────────────────────── */

const PRESETS = ["1", "5", "10", "25"] as const;

function TradePanel({ market, onDone }: { market: Market; onDone: () => void }) {
  const wallet = useWallet();
  const toast = useToast();
  const [side, setSide] = useState<Side>("yes");
  const [amount, setAmount] = useState("5");
  const [busy, setBusy] = useState(false);
  const [burst, setBurst] = useState(0);

  const stake = parseGnot(amount);
  const tooLow = stake !== null && stake < LIMITS.minStakeUgnot;
  const error = amount.trim() === "" ? null : stake === null ? "Enter a valid amount (up to 6 decimals)." : tooLow ? "Minimum stake is 1 GNOT." : null;
  const valid = stake !== null && !tooLow;

  const payout = valid ? estimatePayout(market, side, stake) : 0n;
  const profit = valid ? payout - stake : 0n;
  const newYes = valid ? oddsAfter(market, side, stake) : market.yesBps;

  async function submit() {
    if (!valid || stake === null) return;
    setBusy(true);
    try {
      await wallet.call(side === "yes" ? "BuyYes" : "BuyNo", [String(market.id)], stake);
      setBurst((n) => n + 1);
      toast.push({ tone: "success", title: `You’re in: ${formatGnot(stake)} GNOT on ${side.toUpperCase()}`, description: "The odds update as soon as the block lands." });
      setTimeout(onDone, 1500);
    } catch (e) {
      toast.push({ tone: "error", title: "That stake didn’t go through", description: e instanceof Error ? e.message : friendlyError() });
    } finally { setBusy(false); }
  }

  return (
    <Card className="rise p-5">
      <h2 className="text-lg font-semibold">Back your call</h2>
      <p className="mt-1 text-sm text-subtle">Pick a side and stake GNOT. Winners split the whole pool.</p>

      <div role="radiogroup" aria-label="Choose a side" className="mt-4 grid grid-cols-2 gap-2">
        {(["yes", "no"] as const).map((s) => (
          <button key={s} role="radio" aria-checked={side === s} onClick={() => setSide(s)}
            className={cn("rounded-xl border px-4 py-3 text-left transition active:scale-[0.98]",
              side === s ? (s === "yes" ? "border-yes bg-yes/10" : "border-no bg-no/10") : "border-line hover:border-line-strong")}>
            <span className={cn("block text-sm font-semibold uppercase", s === "yes" ? "text-yes" : "text-no")}>{s}</span>
            <span className="block text-xs text-subtle tabular">{formatPct(s === "yes" ? market.yesBps : 10_000 - market.yesBps)} implied</span>
          </button>
        ))}
      </div>

      <div className="mt-5">
        <label htmlFor="stake" className="text-sm font-medium">Amount (GNOT)</label>
        <div className="mt-1.5 flex gap-2">
          <input id="stake" inputMode="decimal" autoComplete="off" value={amount} onChange={(e) => setAmount(e.target.value)}
            aria-invalid={error ? true : undefined} aria-describedby="stake-error"
            className="h-12 min-w-0 flex-1 rounded-xl border border-line-strong bg-canvas/60 px-4 text-lg font-semibold tabular transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 aria-[invalid=true]:border-no" />
        </div>
        <div className="mt-2 flex gap-2">
          {PRESETS.map((p) => (
            <button key={p} onClick={() => setAmount(p)} className="min-h-11 flex-1 rounded-lg border border-line py-1.5 text-xs font-medium text-subtle transition hover:border-line-strong hover:text-ink active:scale-95 sm:min-h-0">{p}</button>
          ))}
        </div>
        <div className="mt-3">
          <label htmlFor="stake-slider" className="sr-only">Stake amount slider</label>
          <input id="stake-slider" type="range" min={1} max={100} step={1} className="slider"
            value={Math.min(100, Math.max(1, Math.round(Number(amount) || 1)))}
            onChange={(e) => setAmount(e.target.value)}
            style={{ ["--p" as string]: `${Math.min(100, Math.max(0, ((Number(amount) || 1) - 1) / 99 * 100))}%`, ["--fill" as string]: side === "yes" ? "var(--yes)" : "var(--no)" }} />
          <div className="flex justify-between text-[11px] text-faint tabular"><span>1</span><span>25</span><span>50</span><span>75</span><span>100 GNOT</span></div>
        </div>
        <p id="stake-error" role="alert" className="mt-2 min-h-4 text-xs text-no">{error}</p>
      </div>

      <dl className="mt-3 space-y-2 rounded-xl bg-elevated p-4 text-sm tabular">
        <Row label="If " side={side} suffix=" wins you receive" value={valid ? `≈ ${formatGnot(payout)} GNOT` : "—"} strong />
        <Row label="Profit if you’re right" value={valid ? `+${formatGnot(profit < 0n ? 0n : profit)} GNOT` : "—"} />
        <Row label="Return multiple" value={valid && stake > 0n ? `${(Number((payout * 100n) / stake) / 100).toFixed(2)}x` : "—"} />
        <Row label="Yes odds after you stake" value={formatPct(newYes)} />
      </dl>
      <div className="mt-3 rounded-xl bg-elevated px-4 py-3"><OddsBar yesBps={newYes} size="sm" /></div>
      <p className="mt-2 text-xs text-faint">This is an estimate at today’s pools. Payouts shift as others stake, and the final amount is set at resolution.</p>

      <div className="relative mt-5">
        <Burst burstKey={burst} />
        {wallet.status === "connected" ? (
          <Button size="lg" variant={side} className="w-full" disabled={!valid} loading={busy} onClick={submit}>
            {busy ? "Confirm in your wallet…" : valid ? `Back ${side.toUpperCase()} with ${formatGnot(stake ?? 0n)} GNOT` : `Back ${side.toUpperCase()}`}
          </Button>
        ) : (
          <ConnectPrompt />
        )}
      </div>
      {IS_MAINNET ? (
        <p className="mt-3 rounded-xl bg-warn/10 px-3 py-2 text-center text-xs text-warn">Mainnet: stakes use real GNOT. If a market is never resolved, every stake is refundable after 7 days.</p>
      ) : (
        FAUCET_URL && <p className="mt-3 text-center text-xs text-faint">Need testnet GNOT? <a href={FAUCET_URL} target="_blank" rel="noreferrer" className="text-accent hover:underline">Use the faucet</a></p>
      )}
    </Card>
  );
}

function Row({ label, side, suffix, value, strong }: { label: string; side?: Side; suffix?: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-subtle">{label}{side && <span className={cn("font-semibold uppercase", side === "yes" ? "text-yes" : "text-no")}>{side}</span>}{suffix}</dt>
      <dd className={cn(strong ? "text-base font-semibold text-ink" : "text-ink")}>{value}</dd>
    </div>
  );
}

function ConnectPrompt() {
  const { status, connect } = useWallet();
  const toast = useToast();
  return (
    <>
      <Button size="lg" className="w-full" loading={status === "connecting"} disabled={status === "checking"}
        onClick={() => connect().catch((e: unknown) => toast.push({ tone: "error", title: "Couldn’t connect", description: e instanceof Error ? e.message : undefined }))}>
        {status !== "connecting" && <Wallet className="size-4" aria-hidden />} {status === "unavailable" ? "Adena not found: tap for help" : status === "connecting" ? "Approve in Adena" : "Connect wallet to trade"}
      </Button>
      <WalletHint />
    </>
  );
}

/* ───────────────────────── Awaiting resolution ───────────────────────── */

function AwaitingPanel({ market, onDone }: { market: Market; onDone: () => void }) {
  const wallet = useWallet();
  const toast = useToast();
  const now = useNowSec();
  const [busy, setBusy] = useState<"yes" | "no" | null>(null);
  const isResolver = wallet.address === market.resolver;
  const voidIn = now === null ? null : market.endTime + LIMITS.resolveGraceSec - now;

  async function resolve(yes: boolean) {
    setBusy(yes ? "yes" : "no");
    try {
      await wallet.call("Resolve", [String(market.id), String(yes)]);
      toast.push({ tone: "success", title: `Resolved: ${yes ? "YES" : "NO"}`, description: "Winners can now claim." });
      setTimeout(onDone, 1500);
    } catch (e) {
      toast.push({ tone: "error", title: "Couldn’t record the outcome", description: e instanceof Error ? e.message : undefined });
    } finally { setBusy(null); }
  }

  return (
    <Card className="rise p-5">
      <div className="flex items-center gap-2 text-warn"><Hourglass className="size-5" aria-hidden /><h2 className="text-lg font-semibold text-ink">Trading has closed</h2></div>
      {isResolver ? (
        <>
          <p className="mt-3 text-sm text-subtle">You are the resolver. Record the real-world outcome. This is final and public.</p>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <Button variant="yes" size="lg" loading={busy === "yes"} disabled={busy !== null} onClick={() => resolve(true)}>Resolve YES</Button>
            <Button variant="no" size="lg" loading={busy === "no"} disabled={busy !== null} onClick={() => resolve(false)}>Resolve NO</Button>
          </div>
        </>
      ) : (
        <p className="mt-3 text-sm text-subtle"><Gavel className="mr-1.5 inline size-4" aria-hidden />The resolver hasn’t recorded the outcome yet. Check back soon.</p>
      )}
      {voidIn !== null && (
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-elevated p-3 text-xs text-subtle">
          <Clock className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          If no outcome is recorded within {formatRemaining(Math.max(voidIn, 0))} ({formatDateTime(market.endTime + LIMITS.resolveGraceSec)}), the market becomes void and every stake can be refunded.
        </p>
      )}
    </Card>
  );
}

/* ───────────────────────── Settled: claim / refund ───────────────────────── */

function SettledPanel({ market, state, position, loading, onDone }: { market: Market; state: "resolved" | "void"; position: Position | null; loading: boolean; onDone: () => void }) {
  const wallet = useWallet();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [burst, setBurst] = useState(0);

  const claimable = position ? BigInt(position.claimable) : 0n;
  const staked = position ? BigInt(position.yes) + BigInt(position.no) : 0n;
  const isRefund = state === "void";
  const won = !isRefund && claimable > 0n;

  async function claim() {
    setBusy(true);
    try {
      await wallet.call("Claim", [String(market.id)]);
      setClaimed(true);
      setBurst((n) => n + 1);
      toast.push({ tone: "success", title: isRefund ? "Refund on its way" : "Winnings on their way", description: `${formatGnot(claimable)} GNOT is on its way to your wallet.` });
      setTimeout(onDone, 1500);
    } catch (e) {
      toast.push({ tone: "error", title: "Claim failed", description: e instanceof Error ? e.message : undefined });
    } finally { setBusy(false); }
  }

  return (
    <Card className="rise p-5">
      <div className="flex items-center gap-2">
        {isRefund ? <RotateCcw className="size-5 text-subtle" aria-hidden /> : <Trophy className="size-5 text-accent" aria-hidden />}
        <h2 className="text-lg font-semibold">{isRefund ? "Market voided: refunds are open" : `Resolved: ${market.outcome.toUpperCase()}`}</h2>
      </div>
      <p className="mt-2 text-sm text-subtle">
        {isRefund ? "The resolver never recorded an outcome, so every stake is refundable in full." : "Winners split the whole pool in proportion to their stake."}
      </p>

      <div className="relative mt-5">
        <Burst burstKey={burst} count={36} />
        {wallet.status !== "connected" ? <ConnectPrompt />
          : loading || position === null ? <Skeleton className="h-12 w-full" />
          : claimed || position.claimed ? (
            <p className="pop flex items-center justify-center gap-2 rounded-xl border border-yes/30 bg-gradient-to-br from-yes/15 to-accent/10 py-4 text-sm font-medium text-yes"><CheckCircle2 className="size-5" aria-hidden /> {isRefund ? "Refund received" : "Winnings claimed"}</p>
          ) : claimable > 0n ? (
            <Button size="lg" className="w-full" loading={busy} onClick={claim}>{isRefund ? "Refund" : "Claim"} {formatGnot(claimable)} GNOT</Button>
          ) : staked > 0n && !won ? (
            <p className="rounded-xl bg-elevated py-3 text-center text-sm text-subtle">Your side didn’t win this time. Better luck on the next market.</p>
          ) : (
            <p className="rounded-xl bg-elevated py-3 text-center text-sm text-subtle">You had no position in this market.</p>
          )}
      </div>
    </Card>
  );
}

/* ───────────────────────── Position ───────────────────────── */

function PositionCard({ loading, position }: { loading: boolean; position: Position | null }) {
  return (
    <Card className="p-5">
      <h2 className="text-base font-semibold">Your position</h2>
      {loading && !position ? (
        <div className="mt-4 grid grid-cols-2 gap-3"><Skeleton className="h-12" /><Skeleton className="h-12" /></div>
      ) : !position || (position.yes === "0" && position.no === "0") ? (
        <p className="mt-3 text-sm text-subtle">You haven’t staked here yet. Your Yes and No stakes will show up here.</p>
      ) : (
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm tabular">
          <div className="rounded-xl bg-yes/10 p-3"><dt className="text-xs text-yes">Yes</dt><dd className="mt-0.5 font-semibold">{formatGnot(position.yes)} GNOT</dd></div>
          <div className="rounded-xl bg-no/10 p-3"><dt className="text-xs text-no">No</dt><dd className="mt-0.5 font-semibold">{formatGnot(position.no)} GNOT</dd></div>
        </dl>
      )}
    </Card>
  );
}
