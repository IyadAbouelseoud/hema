import { describe, expect, it } from "vitest";
import { analyzeCase, confirmLink, suggestLinks } from "@/lib/engine";
import { SCENARIOS } from "@/lib/fixtures/scenarios";
import { SARA, SARA_DEMO_START } from "@/lib/fixtures/sara";
import { fingerprint } from "@/lib/crypto/hash";
import { fileBundle } from "@/lib/crypto/canonical";

const NOW = new Date("2026-12-04T00:00:00Z");
describe("scenarios S1–S13", () => {
  for (const s of SCENARIOS) it(`${s.id} ${s.titleAr}`, () => {
    const a = analyzeCase(s.input, NOW);
    const L = a.months.find((m) => m.month === s.expect.month)!;
    if (s.expect.retainedDocumented !== undefined) expect(L.retainedDocumented).toBe(s.expect.retainedDocumented);
    if (s.expect.retainedPerStatement !== undefined) expect(L.retainedPerStatement).toBe(s.expect.retainedPerStatement);
    if (s.expect.supervisionGapPct !== undefined) expect(a.supervisionGapPct).toBe(s.expect.supervisionGapPct);
    const codes = a.findings.map((f) => f.code);
    for (const c of s.expect.mustInclude) expect(codes).toContain(c);
    for (const c of s.expect.mustExclude ?? []) expect(codes).not.toContain(c);
  });
});

describe("Sara details (blueprint §2)", () => {
  const a = analyzeCase(SARA);
  it("October: 4,000 documented vs 1,000 per statement", () => {
    const oct = a.months.find((m) => m.month === "2026-10")!;
    expect(oct.retainedDocumented).toBe(4000);
    expect(oct.retainedPerStatement).toBe(1000);
  });
  it("S3 over-half is 62.5%", () => {
    const s3 = analyzeCase(SCENARIOS[2].input).findings.find((f) => f.code === "RETURN_OVER_HALF")!;
    expect(s3.message).toContain("62.5%");
  });
});

describe("link suggestion", () => {
  it("suggests linking a receipt to the open November request; confirming yields 1,000 retained", () => {
    const withTransfer = { ...SARA_DEMO_START, events: [...SARA_DEMO_START.events,
      { id: "x", kind: "outgoing_transfer" as const, date: "2026-11-28", amount: 3000, source: { type: "bank_receipt" as const, evidence: "documented" as const, attachmentIds: [] }, confirmedByUser: true }] };
    const [s] = suggestLinks(withTransfer);
    expect(s.requestId).toBe("nov-req");
    const nov = analyzeCase(confirmLink(withTransfer, s)).months.find((m) => m.month === "2026-11")!;
    expect(nov.retainedDocumented).toBe(1000);
  });
});

describe("fingerprint", () => {
  it("changes when one number is tampered", async () => {
    const now = new Date("2026-12-04T00:00:00Z");
    const b = fileBundle(SARA, analyzeCase(SARA, now));
    const h1 = await fingerprint(b);
    const tampered = JSON.parse(JSON.stringify(b)); tampered.caseFile.events[2].amount = 2000;
    expect(await fingerprint(tampered)).not.toBe(h1);
    expect(await fingerprint(JSON.parse(JSON.stringify(b)))).toBe(h1);
  });
});

describe("S8 corroboration window", () => {
  it("ATM withdrawal 5 days later does not corroborate", async () => {
    const s8 = SCENARIOS.find((s) => s.id === "S8")!;
    const late = { ...s8.input, events: s8.input.events.map((e) => (e.kind === "atm_withdrawal" ? { ...e, date: "2026-12-03" } : e)) };
    const codes = analyzeCase(late).findings.map((f) => f.code);
    expect(codes).toContain("STATEMENT_ONLY_RETURN");
    expect(codes).not.toContain("CIRCUMSTANTIAL_RETURN");
  });
});
