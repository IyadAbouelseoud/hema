import { describe, expect, it } from "vitest";
import { analyzeCase, relocationOptions, scoreOffice, signalsFromCases, triageComplaint, weeklyHours } from "@/lib/engine";
import { COMPLAINTS, FAHD, NETWORK_CASES, OFFICES, REEM } from "@/lib/fixtures/network";
import { SARA } from "@/lib/fixtures/sara";
import { appendEntry, verifyChain } from "@/lib/crypto/chain";
import { tipFor, RIGHTS_TIPS } from "@/lib/legal/tips";
import { LEGAL_REFS } from "@/lib/legal/refs";
import type { AuditEntry } from "@/lib/types";

const NOW = new Date("2026-12-04T00:00:00Z");
const scores = (inspections: Record<string, "satisfactory" | "needs_improvement" | "serious"> = {}, complaints = COMPLAINTS) =>
  OFFICES.map((o) => scoreOffice(signalsFromCases(o.id, NETWORK_CASES, complaints, inspections[o.id], NOW), NOW));

describe("daily loop (v2)", () => {
  it("Sara's attendance week totals ~46 h and stays inside limits", () => {
    const w = weeklyHours(SARA.events).find((x) => x.week === "2026-W48")!;
    expect(w.hours).toBeCloseTo(46.3, 0);
    const codes = analyzeCase(SARA, NOW).findings.map((f) => f.code);
    expect(codes).not.toContain("HOURS_BELOW_MIN");
    expect(codes).toContain("REPORTS_UNSIGNED"); // 2 reports pending > 3 days
  });
  it("Fahd (integrity side): below the training minimum, flagged without any wage finding", () => {
    const codes = analyzeCase(FAHD, NOW).findings.map((f) => f.code);
    expect(codes).toContain("HOURS_BELOW_MIN");
    expect(codes).not.toContain("RETAINED_BELOW_REGISTERED");
  });
  it("Reem: partial and late pay declarations", () => {
    const codes = analyzeCase(REEM, NOW).findings.map((f) => f.code);
    expect(codes).toEqual(expect.arrayContaining(["PAY_PARTIAL", "PAY_LATE"]));
  });
});

describe("office fairness zones (v2)", () => {
  it("healthy offices are green; Sara's office is yellow before any inspection (never red without human verification)", () => {
    const s = scores();
    const z = Object.fromEntries(s.map((x) => [x.officeId, x.zone]));
    expect(z["off-mizan"]).toBe("green");
    expect(z["off-rawasi"]).toBe("green");
    expect(z["off-ufuq"]).toBe("yellow");
  });
  it("a serious inspection result makes red the recommendation", () => {
    const ufuq = scores({ "off-ufuq": "serious" }).find((x) => x.officeId === "off-ufuq")!;
    expect(ufuq.zone).toBe("red");
    expect(ufuq.score).toBeLessThan(50);
  });
  it("one-trainee offices are provisional", () => {
    expect(scores().find((x) => x.officeId === "off-wafa")!.provisional).toBe(true);
  });
  it("relocation: only green offices with seats; same city first; trainee chooses", () => {
    const s = scores({ "off-ufuq": "serious" });
    const opts = relocationOptions(SARA, OFFICES, s);
    expect(opts.length).toBeGreaterThan(0);
    expect(opts.every((o) => o.zone === "green" && o.seatsLeft > 0)).toBe(true);
    expect(opts.map((o) => o.officeId)).not.toContain("off-ufuq");
    expect(opts.map((o) => o.officeId)).not.toContain("off-nukhba"); // full
    expect(OFFICES.find((o) => o.id === opts[0].officeId)!.city).toBe("جدة");
  });
});

describe("complaint triage (v2)", () => {
  it("a documented complaint is forwarded to a human", () => {
    const t = triageComplaint(COMPLAINTS[0], SARA, NOW);
    expect(t.recommendation).toBe("forward");
    expect(t.evidence.documented).toBeGreaterThan(0);
    expect(t.suggestedCategory).toBe("wage_return");
  });
  it("a vague complaint is never rejected — the trainee is asked for what is missing", () => {
    const t = triageComplaint(COMPLAINTS[1], undefined, NOW);
    expect(t.recommendation).toBe("ask_for_info");
    expect(t.missingAr.length).toBeGreaterThanOrEqual(2);
  });
});

describe("audit chain (v2)", () => {
  it("detects an edited past entry", async () => {
    let log: AuditEntry[] = [];
    const payloads = [{ a: 1 }, { b: 2 }, { c: 3 }];
    for (const [i, p] of payloads.entries())
      log = await appendEntry(log, { at: `2026-12-0${i + 1}T10:00:00Z`, actor: "سارة", role: "trainee", action: "add_event", refId: `e${i}`, payload: p });
    expect(await verifyChain(log, payloads)).toEqual({ ok: true, brokenAt: null });
    expect((await verifyChain(log, [{ a: 1 }, { b: 999 }, { c: 3 }])).brokenAt).toBe(1);
    const edited = log.map((e) => (e.seq === 0 ? { ...e, at: "2026-11-30T10:00:00Z" } : e));
    expect((await verifyChain(edited)).brokenAt).toBe(0);
  });
});

describe("rights tips", () => {
  it("rotate deterministically and only cite existing refs", () => {
    expect(tipFor("2026-12-05")).toEqual(tipFor("2026-12-05"));
    for (const t of RIGHTS_TIPS) if (t.legalRefId) expect(LEGAL_REFS[t.legalRefId]).toBeDefined();
  });
});
