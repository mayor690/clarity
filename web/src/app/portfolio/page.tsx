import type { Metadata } from "next";
import { PortfolioView } from "@/components/portfolio-view";

export const metadata: Metadata = { title: "Portfolio" };

export default function PortfolioPage() {
  return (
    <div className="space-y-8">
      <header className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Your positions</h1>
        <p className="mt-3 text-subtle">Everything you’ve staked, what’s claimable, and where each market stands.</p>
      </header>
      <PortfolioView />
    </div>
  );
}
