"use client";

import { useState } from "react";
import { useWallet } from "@/components/wallet-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CHAIN_ID, OWNER_ADDRESS, REALM_PATH, WALLET_RPC_URL } from "@/lib/config";
import { classify, type AdenaResponse } from "@/lib/adena";

interface Entry { label: string; verdict: string; raw: string }

const VERDICT: Record<string, string> = {
  ok: "Worked",
  rejected: "Adena window opened (rejected or closed): this step works",
  pending: "Blocked: an earlier Adena request is still open",
  failed: "Adena sent it and the network refused it",
  other: "Adena failed before showing a window",
};

export function WalletDebug() {
  const { address, status } = useWallet();
  const [log, setLog] = useState<Entry[]>([]);
  const [busy, setBusy] = useState(false);

  async function run(label: string, fn: () => Promise<unknown>) {
    setBusy(true);
    let res: unknown;
    try { res = await fn(); } catch (e) { res = { status: "failure", message: e instanceof Error ? e.message : String(e), threw: true }; }
    const kind = classify(res as AdenaResponse);
    setLog((l) => [{ label, verdict: VERDICT[kind] ?? kind, raw: JSON.stringify(res, null, 2) }, ...l]);
    setBusy(false);
  }

  // Owner-only: these requests are for the person who deployed the realm. Everyone else sees nothing.
  const isOwner = !!address && !!OWNER_ADDRESS && address === OWNER_ADDRESS;
  const adena = typeof window !== "undefined" ? window.adena : undefined;
  const addr = address ?? "";
  const end = Math.floor(Date.now() / 1000) + 86400;
  const create = (extra: Record<string, unknown>) => ({
    type: "/vm.m_call",
    value: { caller: addr, send: "", pkg_path: REALM_PATH, func: "CreateMarket", args: ["Diagnostics test market", "Created from the wallet diagnostics page.", "test", "", String(end), ""], ...extra },
  });

  const tests: { label: string; hint: string; go: () => Promise<unknown> }[] = adena && addr ? [
    { label: "1. Read account and network", hint: "No window. Shows what Adena reports.", go: async () => ({ account: await adena.GetAccount(), network: await adena.GetNetwork() }) },
    { label: "2. Window test: send 0.001 GNOT to yourself", hint: "If this fails before a window, Adena itself cannot open requests on this network.", go: () => adena.DoContract({ messages: [{ type: "/bank.MsgSend", value: { from_address: addr, to_address: addr, amount: "1000ugnot" } }] }) },
    { label: "2b. Same send, with browser notifications off", hint: "Adena shows a notification after sending by default. If this works and test 2 does not, notifications are the cause.", go: () => (adena as unknown as { DoContract: (r: unknown, o: unknown) => Promise<unknown> }).DoContract({ messages: [{ type: "/bank.MsgSend", value: { from_address: addr, to_address: addr, amount: "1000ugnot" } }] }, { withNotification: false }) },
    { label: "2c. Sign only (nothing is sent)", hint: "Asks Adena to sign the same transfer without broadcasting it.", go: () => (adena as unknown as { SignTx: (r: unknown) => Promise<unknown> }).SignTx({ messages: [{ type: "/bank.MsgSend", value: { from_address: addr, to_address: addr, amount: "1000ugnot" } }] }) },
    { label: "3. Realm call with no writes (StatsJSON)", hint: "Tests the contract-call path without storing anything.", go: () => adena.DoContract({ messages: [{ type: "/vm.m_call", value: { caller: addr, send: "", pkg_path: REALM_PATH, func: "StatsJSON", args: [] } }] }) },
    { label: "4. Create market: the request the app sends", hint: "Approve only if you want a test market created.", go: () => adena.DoContract({ messages: [create({ max_deposit: "" })] }) },
    { label: "5. Create market without max_deposit", hint: "Same without the storage-deposit field.", go: () => adena.DoContract({ messages: [create({})] }) },
    { label: "6. Create market with explicit network", hint: "Same with the network named in the request.", go: () => adena.DoContract({ messages: [create({})], networkInfo: { chainId: CHAIN_ID, rpcUrl: WALLET_RPC_URL } } as never) },
  ] : [];

  const report = [`chain=${CHAIN_ID} realm=${REALM_PATH} account=${addr || "none"} status=${status}`, ...log.map((e) => `## ${e.label}\n${e.verdict}\n${e.raw}`)].join("\n\n");

  if (!isOwner) {
    return <p className="mt-6 text-subtle">This page is only available to the project owner&rsquo;s wallet.</p>;
  }

  return (
    <div className="mt-6 space-y-4">
      <p className="text-subtle">
        Runs small, separate requests against Adena so we can see exactly which step fails. Each test opens an Adena window. If it says the request was rejected, the window opened and you closed or rejected it: that is a good sign. Only approve a test if you want what it does.
      </p>
      <Card className="p-4 text-sm">
        <p><span className="text-faint">Network:</span> {CHAIN_ID} · <span className="text-faint">Realm:</span> <span className="break-all font-mono text-xs">{REALM_PATH}</span></p>
        <p className="mt-1"><span className="text-faint">Account:</span> <span className="break-all font-mono text-xs">{addr || "not connected"}</span> · {status}</p>
      </Card>
      {tests.length === 0 && <p className="text-subtle">Waiting for Adena. Reload the page if this stays empty.</p>}
      {tests.map((t) => (
        <Card key={t.label} className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="min-w-0"><p className="font-medium">{t.label}</p><p className="text-xs text-subtle">{t.hint}</p></div>
          <Button size="sm" disabled={busy} onClick={() => run(t.label, t.go)}>Run</Button>
        </Card>
      ))}
      {log.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between"><h2 className="font-semibold">Results</h2>
            <Button size="sm" variant="secondary" onClick={() => void navigator.clipboard.writeText(report)}>Copy full report</Button></div>
          {log.map((e, i) => (
            <Card key={i} className="p-4">
              <p className="font-medium">{e.label}</p>
              <p className="text-sm text-accent">{e.verdict}</p>
              <pre className="mt-2 max-h-56 overflow-auto rounded-lg bg-surface p-3 text-xs">{e.raw}</pre>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
