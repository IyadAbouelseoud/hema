import { describe, expect, it } from "vitest";
import { conflictCheck, conflictResolved, hostCandidates, yearOneCoverage } from "@/lib/domain/rules";
import { awaiting, awaitingAuthority, awaitingParty } from "@/lib/threads";
import { HOST_CASES, MESSAGES, OFFICES, OFFICE_CLIENTS, PLACEMENTS, PLANS, THREADS, TRAINEES } from "@/lib/data/seed";
import type { Message, Placement, Thread } from "@/lib/domain/types";

const t1 = TRAINEES.find((x) => x.id === "t1")!;
const plan = PLANS.find((p) => p.id === t1.planId)!;
const home = OFFICES.find((o) => o.id === t1.officeId)!;

describe("host candidates", () => {
  it("lists every office in the city that practises the case type, available first", () => {
    const out = hostCandidates("labor", "جدة", OFFICES, home.id, PLACEMENTS, "2026-12-07");
    expect(out.map((c) => c.office.id)).toEqual(expect.arrayContaining(["o5", "o6"]));
    expect(out.every((c) => c.office.city === "جدة" && c.office.practiceAreas.includes("labor"))).toBe(true);
    const statuses = out.map((c) => c.status);
    expect(statuses.indexOf("not_hosting")).toBeGreaterThan(statuses.lastIndexOf("available"));
    expect(out.find((c) => c.office.id === "o6")!.status).toBe("not_hosting");
  });
  it("gives a full host the day after its earliest agreement ends", () => {
    const office = { ...OFFICES.find((o) => o.id === "o5")!, hosting: { capacity: 1 } };
    const busy: Placement = { id: "x", traineeId: "t9", hostOfficeId: "o5", caseType: "labor", planItemId: "i5", from: "2026-12-01", to: "2027-01-31", status: "active", assignedBy: "x" };
    const [c] = hostCandidates("labor", "جدة", [office], undefined, [busy], "2026-12-07");
    expect(c.status).toBe("full");
    expect(c.freesAt).toBe("2027-02-01");
  });
});

describe("conflict register", () => {
  it("flags host matters whose client or opponent is a home-office client, and nothing else", () => {
    const entries = conflictCheck(HOST_CASES.o5, OFFICE_CLIENTS.o1);
    const potential = entries.filter((e) => e.match === "potential");
    expect(potential.length).toBeGreaterThan(0);
    for (const e of potential) expect(OFFICE_CLIENTS.o1.includes(e.opponent) || OFFICE_CLIENTS.o1.includes(e.hostClient)).toBe(true);
    for (const e of entries.filter((x) => x.match === "none")) expect(e.reason).toBeUndefined();
  });
  it("clears only when every potential match has a resolution", () => {
    const entries = conflictCheck(HOST_CASES.o5, OFFICE_CLIENTS.o1);
    const reg = { submittedBy: "x", submittedAt: "2026-12-07", checkedAgainst: "o1", entries };
    expect(conflictResolved(reg)).toBe(false);
    expect(conflictResolved({ ...reg, entries: entries.map((e) => e.match === "potential" ? { ...e, resolution: "excluded" as const } : e) })).toBe(true);
    expect(conflictResolved(undefined)).toBe(false);
  });
});

describe("year-one coverage", () => {
  it("marks a finished period that fell short instead of calling it complete", () => {
    const pls = PLACEMENTS.filter((p) => p.traineeId === t1.id);
    const family = plan.items.find((i) => i.caseType === "family")!;
    const done = { [family.id]: family.requiredCount - 1 };
    const row = yearOneCoverage(t1, plan, home, pls, done).find((r) => r.item.id === family.id)!;
    expect(row.by).toBe("placement");
    expect(row.short).toBe(true);
    const full = yearOneCoverage(t1, plan, home, pls, { [family.id]: family.requiredCount }).find((r) => r.item.id === family.id)!;
    expect(full.short).toBe(false);
  });
  it("does not count a proposed agreement as coverage", () => {
    const labor = plan.items.find((i) => i.caseType === "labor")!;
    const proposed: Placement = { id: "p", traineeId: t1.id, hostOfficeId: "o5", caseType: "labor", planItemId: labor.id, from: "2027-01-01", to: "2027-01-31", status: "proposed", assignedBy: "x" };
    const row = yearOneCoverage(t1, plan, home, [proposed]).find((r) => r.item.id === labor.id)!;
    expect(row.by).toBe("none");
  });
});

describe("correspondence", () => {
  const th: Thread = { id: "th", kind: "justification", subject: "s", traineeId: "t2", officeId: "o2", parties: ["trainee", "office"], createdAt: "2026-12-01T09:00:00Z", createdBy: "x", status: "open" };
  const ask: Message = { id: "a", threadId: "th", from: "ريم", role: "authority", at: "2026-12-01T09:00:00Z", body: "?", kind: "request" };
  it("waits on both parties after the authority asks", () => {
    expect(awaitingParty(th, [ask], "trainee")).toBe(true);
    expect(awaitingParty(th, [ask], "office")).toBe(true);
    expect(awaitingAuthority(th, [ask])).toBe(false);
  });
  it("hands the decision to the authority once a party replies, and stops when closed", () => {
    const reply: Message = { id: "b", threadId: "th", from: "t", role: "trainee", at: "2026-12-02T09:00:00Z", body: "!", kind: "justification" };
    expect(awaitingParty(th, [ask, reply], "trainee")).toBe(false);
    expect(awaitingParty(th, [ask, reply], "office")).toBe(true);
    expect(awaitingAuthority(th, [ask, reply])).toBe(true);
    expect(awaiting({ ...th, status: "closed" }, [ask, reply], "authority")).toBe(false);
  });
  it("seed threads are consistent with their messages", () => {
    for (const m of MESSAGES) expect(THREADS.some((t) => t.id === m.threadId)).toBe(true);
  });
});
