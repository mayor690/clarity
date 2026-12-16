import { describe, expect, test } from "bun:test";
import { AdenaError, classify, isGood, connectWallet, describe as explain, establish, sendTransaction, waitForAdena, type AdenaApi, type AdenaResponse, type ChainInfo } from "./adena";

const MAINNET: ChainInfo = { id: "gnoland-1", name: "Gno.land", rpcUrl: "https://rpc.gno.land:443", isMainnet: true };
const ONYX: ChainInfo = { id: "onyx-1", name: "Gno.land Onyx Testnet", rpcUrl: "https://rpc.onyx.testnets.gno.land:443", isMainnet: false };

const ok = (data: unknown = {}, type = "OK"): AdenaResponse => ({ code: 0, status: "success", type, message: "ok", data });
const fail = (code: number, type: string, message = type): AdenaResponse => ({ code, status: "failure", type, message });

/** A small model of Adena's documented behaviour: approval is per chain, mainnet only shows with Testnet Mode off. */
function fakeAdena(init: { chain: string; approved: string[]; testnetMode?: boolean; legacy?: boolean; reject?: boolean; locked?: boolean }) {
  const s = { chain: init.chain, approved: new Set(init.approved), testnetMode: init.testnetMode ?? false, known: new Set(["gnoland-1", "onyx-1"]) };
  const calls: string[] = [];
  const api: AdenaApi = {
    async AddEstablish(_name, chainIds) {
      calls.push(chainIds ? `AddEstablish[${[chainIds].flat().join(",")}]` : "AddEstablish");
      if (init.locked) return fail(2000, "WALLET_LOCKED");
      if (init.legacy && chainIds) return fail(1002, "INVALID_FORMAT");
      const ids = chainIds ? [chainIds].flat() : [s.chain];
      if (ids.some((id) => !s.known.has(id))) return fail(4004, "UNADDED_NETWORK");
      if (ids.every((id) => s.approved.has(id))) return fail(4001, "ALREADY_CONNECTED");
      if (init.reject) return fail(4000, "CONNECTION_REJECTED", "User rejected the connection");
      ids.forEach((id) => s.approved.add(id));
      return ok({}, "CONNECTION_SUCCESS");
    },
    async GetAccount() {
      calls.push("GetAccount");
      if (init.locked) return fail(2000, "WALLET_LOCKED");
      if (!s.approved.has(s.chain)) return fail(1000, "NOT_CONNECTED");
      return ok({ address: "g1testaddress", chainId: s.chain }, "GET_ACCOUNT") as AdenaResponse<{ address: string; chainId?: string }>;
    },
    async GetNetwork() {
      calls.push("GetNetwork");
      if (!s.approved.has(s.chain)) return fail(1000, "NOT_CONNECTED");
      return ok({ chainId: s.chain }, "GET_NETWORK") as AdenaResponse<{ chainId: string }>;
    },
    async SwitchNetwork(id) {
      calls.push(`SwitchNetwork[${id}]`);
      if (!s.known.has(id) || (id === "gnoland-1" && s.testnetMode)) return fail(4004, "UNADDED_NETWORK");
      s.chain = id;
      return ok({ chainId: id }, "SWITCH_NETWORK_SUCCESS");
    },
    async AddNetwork(n) { calls.push(`AddNetwork[${n.chainId}]`); s.known.add(n.chainId); return ok(); },
    async DoContract() {
      calls.push("DoContract");
      if (!s.approved.has(s.chain)) return fail(1000, "NOT_CONNECTED");
      return ok({ hash: "HASH" }, "TRANSACTION_SENT") as AdenaResponse<{ hash?: string }>;
    },
  };
  return { api, s, calls };
}

describe("classify", () => {
  test("maps Adena's documented results", () => {
    expect(classify(ok())).toBe("ok");
    expect(classify(fail(4001, "ALREADY_CONNECTED"))).toBe("already");
    expect(classify(fail(1000, "NOT_CONNECTED"))).toBe("not-connected");
    expect(classify(fail(2000, "WALLET_LOCKED"))).toBe("locked");
    expect(classify(fail(3002, "NO_ACCOUNT"))).toBe("no-account");
    expect(classify(fail(4004, "UNADDED_NETWORK"))).toBe("unknown-network");
    expect(classify(fail(4000, "X", "User rejected the request"))).toBe("rejected");
    expect(classify(fail(9999, "SOMETHING_ELSE"))).toBe("other");
  });
});

describe("the mainnet bug: approval is per chain", () => {
  test("a site approved only on Onyx gets approved on mainnet when the app asks for gnoland-1", async () => {
    const { api, s } = fakeAdena({ chain: "gnoland-1", approved: ["onyx-1"], testnetMode: false });
    const session = await connectWallet(api, "Clarity", MAINNET);
    expect(session.chainId).toBe("gnoland-1");
    expect(s.approved.has("gnoland-1")).toBe(true);
  });

  test("the old call (name only) would have approved the wrong chain", async () => {
    const { api, s } = fakeAdena({ chain: "onyx-1", approved: [], testnetMode: true });
    await api.AddEstablish("Clarity");
    expect(s.approved.has("onyx-1")).toBe(true);
    expect(s.approved.has("gnoland-1")).toBe(false); // exactly the state that made mainnet fail
  });

  test("Adena on Onyx in Testnet Mode: mainnet is approved, then a clear instruction to turn Testnet Mode off", async () => {
    const { api, s } = fakeAdena({ chain: "onyx-1", approved: ["onyx-1"], testnetMode: true });
    const err = await connectWallet(api, "Clarity", MAINNET).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(AdenaError);
    expect((err as AdenaError).kind).toBe("wrong-network");
    expect((err as AdenaError).message).toContain("Testnet Mode off");
    expect(s.approved.has("gnoland-1")).toBe(true);
  });

  test("Adena on another chain with Testnet Mode off: switches to mainnet and reads the account there", async () => {
    const { api, s, calls } = fakeAdena({ chain: "onyx-1", approved: ["onyx-1"], testnetMode: false });
    const session = await connectWallet(api, "Clarity", MAINNET);
    expect(session.chainId).toBe("gnoland-1");
    expect(s.chain).toBe("gnoland-1");
    expect(calls).toContain("SwitchNetwork[gnoland-1]");
    expect(calls).not.toContain("AddNetwork[gnoland-1]"); // mainnet is built in, never re-added
  });
});

describe("connection edge cases", () => {
  test("an older Adena that only takes a name still connects", async () => {
    const { api, calls } = fakeAdena({ chain: "gnoland-1", approved: [], legacy: true });
    const session = await connectWallet(api, "Clarity", MAINNET);
    expect(session.address).toBe("g1testaddress");
    expect(calls.filter((c) => c.startsWith("AddEstablish")).length).toBe(2); // chain list refused, then name only
  });

  test("already approved is success, not an error", async () => {
    const { api } = fakeAdena({ chain: "gnoland-1", approved: ["gnoland-1"] });
    await expect(establish(api, "Clarity", MAINNET)).resolves.toBeUndefined();
  });

  test("a rejected pop-up stops at once and is never retried", async () => {
    const { api, calls } = fakeAdena({ chain: "gnoland-1", approved: [], reject: true });
    const err = await connectWallet(api, "Clarity", MAINNET).catch((e: unknown) => e);
    expect((err as AdenaError).kind).toBe("rejected");
    expect(calls.filter((c) => c.startsWith("AddEstablish")).length).toBe(1);
  });

  test("a locked wallet says so", async () => {
    const { api } = fakeAdena({ chain: "gnoland-1", approved: [], locked: true });
    const err = await connectWallet(api, "Clarity", MAINNET).catch((e: unknown) => e);
    expect((err as AdenaError).kind).toBe("locked");
    expect((err as AdenaError).message).toContain("locked");
  });

  test("a custom testnet chain Adena does not know is added, then used", async () => {
    const { api, s } = fakeAdena({ chain: "gnoland-1", approved: ["gnoland-1"] });
    s.known.delete("onyx-1");
    const custom: ChainInfo = { ...ONYX, id: "onyx-1" };
    s.testnetMode = true;
    const session = await connectWallet(api, "Clarity", custom);
    expect(session.chainId).toBe("onyx-1");
  });
});

describe("sending transactions", () => {
  const req = { messages: [{ type: "/vm.m_call", value: {} }] };

  test("sends when everything is right", async () => {
    const { api } = fakeAdena({ chain: "gnoland-1", approved: ["gnoland-1"] });
    const res = await sendTransaction(api, "Clarity", MAINNET, req);
    expect(res.data?.hash).toBe("HASH");
  });

  test("if Adena says the site is not approved (error 1000), it approves once and retries once", async () => {
    const { api, s, calls } = fakeAdena({ chain: "gnoland-1", approved: ["gnoland-1"] });
    s.approved.delete("gnoland-1"); // e.g. approval cleared since the page loaded
    const res = await sendTransaction(api, "Clarity", MAINNET, req);
    expect(res.data?.hash).toBe("HASH");
    expect(calls.filter((c) => c === "DoContract").length).toBe(2);
  });

  test("switches to the app's chain before sending", async () => {
    const { api, s } = fakeAdena({ chain: "onyx-1", approved: ["onyx-1", "gnoland-1"], testnetMode: false });
    await sendTransaction(api, "Clarity", MAINNET, req);
    expect(s.chain).toBe("gnoland-1");
  });
});

describe("detection and wording", () => {
  test("finds an extension that injects late", async () => {
    let injected: AdenaApi | undefined;
    setTimeout(() => { injected = fakeAdena({ chain: "gnoland-1", approved: [] }).api; }, 120);
    const found = await waitForAdena(() => injected, 1000, 20);
    expect(found).not.toBeNull();
  });

  test("gives up after the timeout when there is no wallet", async () => {
    expect(await waitForAdena(() => undefined, 120, 20)).toBeNull();
  });

  test("messages name the network and the fix", () => {
    expect(explain("not-connected", MAINNET)).toContain("Gno.land");
    expect(explain("wrong-network", MAINNET)).toContain("Testnet Mode off");
    expect(explain("wrong-network", ONYX)).toContain("Testnet Mode on");
  });
});

describe("transaction failures are never mistaken for success", () => {
  // Adena reuses code 4001 for ALREADY_CONNECTED, TRANSACTION_FAILED and UNADDED_NETWORK: only `type` tells them apart.
  test("a failed transaction (code 4001) is a failure, not 'already connected'", () => {
    const res: AdenaResponse = { code: 4001, status: "failure", type: "TRANSACTION_FAILED", message: "Adena could not execute the transaction.", data: { error: "insufficient fees" } };
    expect(classify(res)).toBe("failed");
    expect(isGood(classify(res))).toBe(false);
    expect(explain("failed", MAINNET, res)).toBe("insufficient fees");
  });
  test("an unanswered earlier request (1001) is reported with the fix", () => {
    const res: AdenaResponse = { code: 1001, status: "failure", type: "UNRESOLVED_TRANSACTION_EXISTS", message: "pending" };
    expect(classify(res)).toBe("pending");
    expect(explain("pending", MAINNET, res)).toContain("approve or reject the pending request");
  });
  test("other documented failures map to their own kind", () => {
    expect(classify({ code: 4000, status: "failure", type: "TRANSACTION_REJECTED" })).toBe("rejected");
    expect(classify({ code: 3001, status: "failure", type: "ACCOUNT_MISMATCH" })).toBe("mismatch");
    expect(classify({ code: 1002, status: "failure", type: "INVALID_FORMAT", message: "bad" })).toBe("invalid");
    expect(classify({ code: 4001, status: "failure", type: "UNADDED_NETWORK" })).toBe("unknown-network");
    expect(classify({ code: 4001, status: "failure", type: "NETWORK_TIMEOUT" })).toBe("timeout");
    expect(classify({ code: 0, status: "success", type: "TRANSACTION_SUCCESS" })).toBe("ok");
  });
  test("a pending request stops establish instead of opening another prompt", async () => {
    let calls = 0;
    const api = { AddEstablish: async () => { calls++; return { code: 1001, status: "failure", type: "UNRESOLVED_TRANSACTION_EXISTS" } as AdenaResponse; } } as unknown as AdenaApi;
    await expect(establish(api, "Clarity", MAINNET)).rejects.toMatchObject({ kind: "pending" });
    expect(calls).toBe(1);
  });
});
