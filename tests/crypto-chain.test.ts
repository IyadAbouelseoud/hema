import { describe, expect, it } from "vitest";
import { appendEntry, exportChain, tamperDemo, verifyChain } from "@/lib/crypto/chain";
import type { AuditEntry } from "@/lib/types";

async function sample() {
  let log: AuditEntry[] = [];
  const payloads = [{ amount: 4000 }, { amount: 3000 }, { amount: 1000 }];
  for (const [i, payload] of payloads.entries()) {
    log = await appendEntry(log, { at: "2026-12-05T08:00:00Z", actor: "demo", role: "admin", action: "test", refId: String(i), payload });
  }
  return { log, payloads };
}

describe("audit chain", () => {
  it("detects reordered entries", async () => {
    const { log } = await sample();
    expect(await verifyChain([log[0], log[2], log[1]])).toEqual({ ok: false, brokenAt: 1 });
  });
  it("detects a deleted middle entry", async () => {
    const { log } = await sample();
    expect(await verifyChain([log[0], log[2]])).toEqual({ ok: false, brokenAt: 1 });
  });
  it("detects an edited payload", async () => {
    const { log, payloads } = await sample();
    expect(await verifyChain(log, [payloads[0], { amount: 2000 }, payloads[2]])).toEqual({ ok: false, brokenAt: 1 });
  });
  it("exports the head and preserves the original during a tamper demo", async () => {
    const { log, payloads } = await sample();
    expect(JSON.parse(await exportChain(log, payloads).text())).toEqual({ entries: log, payloads, head: log[2].hash });
    expect(await verifyChain(tamperDemo(log, 1))).toEqual({ ok: false, brokenAt: 1 });
    expect(await verifyChain(log, payloads)).toEqual({ ok: true, brokenAt: null });
  });
});
