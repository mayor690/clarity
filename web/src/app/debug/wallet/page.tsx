import type { Metadata } from "next";
import { WalletDebug } from "@/components/wallet-debug";

export const metadata: Metadata = { title: "Wallet diagnostics", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-semibold">Wallet diagnostics</h1>
      <p className="mt-2 text-subtle">
        Runs small, separate requests against Adena so we can see exactly which step fails. Each test opens an Adena window. If it says the request was rejected, the window opened and you closed or rejected it: that is a good sign. Only approve a test if you want what it does.
      </p>
      <WalletDebug />
    </div>
  );
}
