"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye } from "lucide-react";
import type { Market } from "@/lib/types";
import { LIMITS } from "@/lib/limits";
import { IS_MAINNET } from "@/lib/config";
import { useWallet } from "@/components/wallet-provider";
import { useToast } from "@/components/toast";
import { WalletHint } from "@/components/wallet-notice";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { MarketCard } from "@/components/market-card";

const ADDRESS_RE = /^g1[a-z0-9]{38}$/;
const PRESETS = [
  { label: "1 hour", sec: 3600 },
  { label: "24 hours", sec: 86_400 },
  { label: "7 days", sec: 604_800 },
  { label: "30 days", sec: 2_592_000 },
] as const;

/** datetime-local value (local time) for a unix timestamp. */
function toLocalInput(unix: number): string {
  const d = new Date(unix * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function CreateForm() {
  const router = useRouter();
  const wallet = useWallet();
  const toast = useToast();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");
  const [end, setEnd] = useState(() => toLocalInput(Math.floor(Date.now() / 1000) + 86_400));
  const [resolver, setResolver] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);

  const endUnix = useMemo(() => Math.floor(new Date(end).getTime() / 1000), [end]);

  const errors = useMemo(() => {
    const nowSec = Math.floor(Date.now() / 1000);
    const e: Partial<Record<"title" | "description" | "category" | "note" | "end" | "resolver", string>> = {};
    if (!title.trim()) e.title = "Ask a question people can answer with Yes or No.";
    else if (title.trim().length > LIMITS.title) e.title = `Keep it under ${LIMITS.title} characters.`;
    if (description.trim().length > LIMITS.description) e.description = `Keep it under ${LIMITS.description} characters.`;
    if (category.trim().length > LIMITS.category) e.category = `Keep it under ${LIMITS.category} characters.`;
    if (note.trim().length > LIMITS.note) e.note = `Keep it under ${LIMITS.note} characters.`;
    if (!Number.isFinite(endUnix)) e.end = "Pick an end date.";
    else if (endUnix < nowSec + LIMITS.minDurationSec) e.end = "Trading must stay open for at least 10 minutes.";
    else if (endUnix > nowSec + LIMITS.maxDurationSec) e.end = "End date must be within one year.";
    if (resolver.trim() && !ADDRESS_RE.test(resolver.trim())) e.resolver = "That doesn’t look like a valid g1… address.";
    return e;
  }, [title, description, category, note, endUnix, resolver]);

  const hasErrors = Object.keys(errors).length > 0;
  const show = (k: keyof typeof errors) => (touched ? errors[k] ?? null : null);

  const preview: Market = {
    id: 0, title: title.trim(), description, category: category.trim().toLowerCase(), note,
    creator: wallet.address ?? "", resolver: resolver.trim() || wallet.address || "",
    createdAt: 0, endTime: Number.isFinite(endUnix) ? endUnix : 0, resolvedAt: 0,
    yesPool: "0", noPool: "0", yesBps: 5000, traders: 0, state: "open", outcome: "none",
  };

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    setTouched(true);
    if (hasErrors) return;
    setBusy(true);
    try {
      await wallet.call("CreateMarket", [title.trim(), description.trim(), category.trim(), note.trim(), String(endUnix), resolver.trim()]);
      toast.push({ tone: "success", title: "Your market is live", description: "Taking you back to the markets…" });
      setTimeout(() => { router.push("/"); router.refresh(); }, 1800);
    } catch (e) {
      toast.push({ tone: "error", title: "Couldn’t open the market", description: e instanceof Error ? e.message : undefined });
    } finally { setBusy(false); }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <form onSubmit={submit} noValidate className="space-y-6">
        <Card className="space-y-6 p-6">
          <Field label="Question" htmlFor="title" hint={`${title.trim().length}/${LIMITS.title}`} error={show("title")}>
            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Will ETH close above $5,000 on 31 Dec?" aria-invalid={!!show("title")} maxLength={LIMITS.title + 20} />
          </Field>
          <Field label="Description" htmlFor="desc" hint="Optional · resolution criteria" error={show("description")}>
            <Textarea id="desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Explain exactly how this will be decided and which source counts." aria-invalid={!!show("description")} />
          </Field>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field label="Category" htmlFor="cat" hint="Optional" error={show("category")}>
              <Input id="cat" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="crypto" aria-invalid={!!show("category")} />
            </Field>
            <Field label="Trading ends" htmlFor="end" error={show("end")}>
              <Input id="end" type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} aria-invalid={!!show("end")} />
            </Field>
          </div>
          <div className="flex flex-wrap gap-2" aria-label="Duration presets">
            {PRESETS.map((p) => (
              <button key={p.label} type="button" onClick={() => setEnd(toLocalInput(Math.floor(Date.now() / 1000) + p.sec))}
                className="min-h-11 rounded-full border border-line px-3.5 py-1.5 text-xs text-subtle sm:min-h-0 transition hover:border-line-strong hover:text-ink active:scale-95">{p.label}</button>
            ))}
          </div>
        </Card>

        <Card className="space-y-6 p-6">
          <Field label="Resolver" htmlFor="resolver" hint="Optional · defaults to you" error={show("resolver")}>
            <Input id="resolver" value={resolver} onChange={(e) => setResolver(e.target.value)} placeholder={wallet.address ?? "g1…"} className="font-mono text-xs" aria-invalid={!!show("resolver")} />
          </Field>
          <Field label="Creator note" htmlFor="note" hint="Optional" error={show("note")}>
            <Textarea id="note" value={note} onChange={(e) => setNote(e.target.value)} className="min-h-16" placeholder="Anything traders should know before staking." aria-invalid={!!show("note")} />
          </Field>
          <p className="rounded-xl bg-elevated p-3 text-xs text-subtle">The resolver alone decides the outcome. If they never do, every stake becomes refundable 7 days after trading ends.</p>
        </Card>

        {IS_MAINNET && <p className="rounded-xl bg-warn/10 px-4 py-3 text-sm text-warn">Mainnet: opening a market uses real GNOT for the network fee and a small storage deposit. Markets cannot be edited or deleted.</p>}

        {wallet.status === "connected" ? (
          <Button type="submit" size="lg" className="w-full sm:w-auto" loading={busy}>{busy ? "Confirm in your wallet…" : "Open this market"}</Button>
        ) : (
          <Button type="button" size="lg" className="w-full sm:w-auto" loading={wallet.status === "connecting"} disabled={wallet.status === "checking"}
            onClick={() => wallet.connect().catch((e: unknown) => toast.push({ tone: "error", title: "Couldn’t connect", description: e instanceof Error ? e.message : undefined }))}>
            {wallet.status === "unavailable" ? "Adena not found: tap for help" : wallet.status === "connecting" ? "Approve in Adena" : "Connect wallet to open a market"}
          </Button>
        )}
        <WalletHint />
      </form>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <p className="mb-3 flex items-center gap-2 text-sm font-medium text-subtle"><Eye className="size-4" aria-hidden /> How it will look</p>
        <MarketCard market={preview} preview />
      </aside>
    </div>
  );
}
