import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Scale, ShieldCheck, Undo2, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { gnowebSourceUrl } from "@/lib/config";

export const metadata: Metadata = { title: "How it works" };

const STEPS = [
  { n: 1, title: "Someone asks a question", body: "Anyone can create a market with a Yes/No question, an end time and a resolver." },
  { n: 2, title: "Traders stake on a side", body: "Stake GNOT on Yes or No before the market ends. All stakes form one shared pool." },
  { n: 3, title: "The resolver records the outcome", body: "After trading closes, the designated resolver — and only they — marks Yes or No." },
  { n: 4, title: "Winners claim the pool", body: "Winning stakes split the entire pool pro rata. One click to claim." },
] as const;

const PROMISES = [
  { Icon: Scale, title: "Simple pricing", body: "Odds are each side’s share of the pool. Payout = your stake × total pool ÷ winning pool. No curve, no hidden spread." },
  { Icon: Undo2, title: "Refund guarantee", body: "If a market isn’t resolved within 7 days of ending, it becomes void and everyone can reclaim their full stake." },
  { Icon: ShieldCheck, title: "No admin, no fees", body: "The realm can’t mint, can’t pause and can’t take a cut. It can never owe more than it holds." },
  { Icon: Users, title: "Trust the resolver, knowingly", body: "Each market shows who resolves it before you stake. Pick markets whose resolver you’d trust." },
] as const;

export default function HowItWorksPage() {
  return (
    <div className="space-y-14">
      <header className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">How Clarity works</h1>
        <p className="mt-3 text-subtle">Four steps and a few promises. Everything below is enforced by a Gno realm you can read in full.</p>
      </header>

      <ol className="grid gap-4 sm:grid-cols-2">
        {STEPS.map((s) => (
          <li key={s.n}><Card className="h-full p-6">
            <span className="grid size-8 place-items-center rounded-full bg-accent/15 text-sm font-semibold text-accent">{s.n}</span>
            <h2 className="mt-4 text-lg font-semibold">{s.title}</h2>
            <p className="mt-1.5 text-sm text-subtle">{s.body}</p>
          </Card></li>
        ))}
      </ol>

      <section aria-labelledby="promises">
        <h2 id="promises" className="text-2xl font-semibold tracking-tight">What you can rely on</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {PROMISES.map(({ Icon, title, body }) => (
            <Card key={title} className="p-6">
              <Icon className="size-5 text-accent" aria-hidden />
              <h3 className="mt-3 font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm text-subtle">{body}</p>
            </Card>
          ))}
        </div>
      </section>

      <Card className="p-6">
        <h2 className="text-lg font-semibold">Worked example</h2>
        <p className="mt-2 text-sm text-subtle">Alice stakes 3 GNOT on Yes. Bob stakes 1 GNOT on No. Pool = 4 GNOT, Yes is 75%. If Yes wins, Alice (the only winner) receives 3 × 4 ÷ 3 = <strong className="text-ink">4 GNOT</strong>: her stake plus Bob’s.</p>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Button asChild size="lg"><Link href="/">Explore markets</Link></Button>
        <Button asChild size="lg" variant="secondary"><a href={gnowebSourceUrl()} target="_blank" rel="noreferrer">Read the source <ExternalLink className="size-4" aria-hidden /></a></Button>
      </div>
    </div>
  );
}
