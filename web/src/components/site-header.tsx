import Link from "next/link";
import { ConnectButton } from "@/components/connect-button";
import { NavLinks } from "@/components/nav-links";
import { ThemeToggle } from "@/components/theme-toggle";
import { CHAIN_ID, IS_MAINNET, NETWORK_LABEL } from "@/lib/config";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 rounded-lg" aria-label="Clarity home">
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
        <defs>
          <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="var(--accent)" /><stop offset="1" stopColor="var(--yes)" /></linearGradient>
        </defs>
        <circle cx="16" cy="16" r="13" fill="none" stroke="url(#lg)" strokeWidth="3" />
        <circle cx="16" cy="16" r="4.5" fill="url(#lg)" />
      </svg>
      <span className="font-[family-name:var(--font-display)] text-lg font-semibold tracking-tight">Clarity</span>
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Logo />
          <NavLinks />
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-2 rounded-full border border-line px-3 py-1.5 text-xs text-subtle sm:inline-flex" title={`Network: ${CHAIN_ID}`}>
            <span className="relative flex size-2"><span className={`ping-soft absolute inline-flex size-full rounded-full ${IS_MAINNET ? "bg-warn" : "bg-yes"}`} /><span className={`relative inline-flex size-2 rounded-full ${IS_MAINNET ? "bg-warn" : "bg-yes"}`} /></span>
            {NETWORK_LABEL}
          </span>
          <ThemeToggle />
          <ConnectButton />
        </div>
      </div>
    </header>
  );
}
