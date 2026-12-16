"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Coins, Target, Wallet, X } from "lucide-react";
import { FAUCET_URL, IS_MAINNET, NETWORK_LABEL } from "@/lib/config";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const KEY = "clarity:tour-seen";
export const OPEN_TOUR_EVENT = "clarity:open-tour";

type Step = { Icon: typeof Wallet; title: string; body: string; link?: { href: string; label: string } };

const STEPS: Step[] = [
  IS_MAINNET
    ? { Icon: Wallet, title: "Connect Adena", body: "Install the Adena wallet and connect it. In Adena, turn Testnet Mode off so Gno.land Mainnet is available; Clarity then switches to it for you. Stakes use real GNOT, so start small." }
    : { Icon: Wallet, title: "Connect Adena", body: `Install the Adena wallet and connect it. Clarity offers to add or switch to ${NETWORK_LABEL} for you. You can grab free test GNOT from the faucet.`, link: { href: FAUCET_URL, label: "Open the faucet" } },
  { Icon: Target, title: "Back a side", body: "Open any market, pick Yes or No and drag the slider. You see your payout and the new odds before you sign anything." },
  { Icon: Coins, title: "Collect your share", body: "Once the resolver records the outcome, winners claim their share of the whole pool. If nobody resolves within 7 days, every stake is refunded." },
];

/** First-visit walkthrough. Opens once on the home page; re-openable from the footer. */
export function Tour() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const primary = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const close = useCallback(() => {
    try { localStorage.setItem(KEY, "1"); } catch { /* ignore */ }
    setOpen(false);
    returnFocus.current?.focus();
  }, []);

  useEffect(() => {
    const show = () => { returnFocus.current = document.activeElement as HTMLElement | null; setStep(0); setOpen(true); };
    window.addEventListener(OPEN_TOUR_EVENT, show);
    let timer: ReturnType<typeof setTimeout> | undefined;
    let seen = true;
    try { seen = localStorage.getItem(KEY) === "1"; } catch { /* treat as seen */ }
    if (!seen && pathname === "/") timer = setTimeout(show, 1400);
    return () => { window.removeEventListener(OPEN_TOUR_EVENT, show); if (timer) clearTimeout(timer); };
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    primary.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, step, close]);

  if (!open) return null;
  const s = STEPS[step]!;
  const last = step === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      <button type="button" aria-label="Close tour" onClick={close} className="absolute inset-0 bg-canvas/70 backdrop-blur-sm" tabIndex={-1} />
      <div className="pop glass hairline-top relative w-full max-w-md rounded-3xl border border-line-strong p-6 shadow-card">
        <button type="button" onClick={close} aria-label="Skip tour" className="absolute right-3 top-3 grid size-11 place-items-center rounded-full text-subtle transition hover:bg-elevated hover:text-ink sm:size-9"><X className="size-4" aria-hidden /></button>
        <div className="flex items-center gap-1.5" aria-hidden>
          {STEPS.map((_, i) => <span key={i} className={cn("h-1 rounded-full transition-all", i === step ? "w-8 bg-accent" : i < step ? "w-4 bg-accent/50" : "w-4 bg-line-strong")} />)}
        </div>
        <div className="mt-6 grid size-12 place-items-center rounded-2xl bg-accent/10 text-accent"><s.Icon className="size-6" aria-hidden /></div>
        <p className="mt-5 text-xs font-medium uppercase tracking-widest text-faint">Step {step + 1} of {STEPS.length}</p>
        <h2 id="tour-title" className="mt-1 text-2xl font-semibold">{s.title}</h2>
        <p className="mt-2 text-subtle">{s.body}</p>
        {s.link && <a href={s.link.href} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm text-accent hover:underline">{s.link.label}</a>}
        <div className="mt-7 flex items-center justify-between gap-3">
          <Button variant="ghost" onClick={() => (step === 0 ? close() : setStep(step - 1))}>{step === 0 ? "Skip" : "Back"}</Button>
          <Button ref={primary} size="lg" onClick={() => (last ? close() : setStep(step + 1))}>{last ? "Start exploring" : "Next"}</Button>
        </div>
      </div>
    </div>
  );
}

/** Footer link that re-opens the tour. */
export function TourLink() {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_TOUR_EVENT))} className="inline-flex min-h-11 items-center transition hover:text-ink sm:min-h-0">
      Take the tour
    </button>
  );
}
