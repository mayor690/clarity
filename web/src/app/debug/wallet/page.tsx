import type { Metadata } from "next";
import { WalletDebug } from "@/components/wallet-debug";

export const metadata: Metadata = { title: "Wallet diagnostics", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-semibold">Owner tools</h1>
      <WalletDebug />
    </div>
  );
}
