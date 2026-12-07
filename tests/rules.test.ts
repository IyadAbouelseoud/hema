import { describe, expect, it } from "vitest";
import { coverageSummary, hostOffices, agreementReady, trainingYear, yearOneCoverage, checkSession, escalation, lastDueMonth, licencePassport, planGaps, riskScore, REFERRAL_MONTHS } from "@/lib/domain/rules";
import { PLACEMENTS, INSPECTIONS, NAJIZ_SESSIONS, OFFICES, PLANS, REPORTS, TRAINEES } from "@/lib/data/seed";

const now = new Date("2026-12-07T09:00:00Z");
const t = (id: string) => TRAINEES.find((x) => x.id === id)!;

describe("report deadline", () => {
  it("November is not due yet on 7 December", () => {
    expect(lastDueMonth(now)).toBe("2026-10");
    expect(lastDueMonth(new Date("2026-12-11T09:00:00Z"))).toBe("2026-11");
  });
});

describe("escalation ladder", () => {
  it("on track when every due month is reported", () => {
    expect(escalation(t("t1"), REPORTS, [], [], now).stage).toBe("on_track");
  });
  it("late after one missing month", () => {
    expect(escalation(t("t3"), REPORTS, [], [], now).stage).toBe("late");
  });
  it(`referred after ${REFERRAL_MONTHS} silent months`, () => {
    const e = escalation(t("t2"), REPORTS, [], [], now);
    expect(e.stage).toBe("referred");
    expect(e.silentMonths).toBe(3);
  });
  it("a justification pauses the ladder without erasing the missing months", () => {
    const e = escalation(t("t2"), REPORTS, [{ id: "j", traineeId: "t2", month: "2026-10", text: "إجازة مرضية", at: "2026-11-02" }], [], now);
    expect(e.stage).toBe("paused");
    expect(e.missing).toContain("2026-08");
  });
  it("contact in the month counts as not silent", () => {
    const e = escalation(t("t2"), REPORTS, [], [{ traineeId: "t2", at: "2026-10-15T10:00:00Z", channel: "call" }], now);
    expect(e.stage).not.toBe("referred");
  });
});

describe("Najiz session check", () => {
  it("confirmed when the record matches", () => {
    expect(checkSession({ najizRef: "JD-4471-20519", date: "2026-11-09", role: "assisting" }, "t1", NAJIZ_SESSIONS).check).toBe("confirmed");
  });
  it("needs review when the date differs", () => {
    expect(checkSession({ najizRef: "JD-4471-20519", date: "2026-11-10", role: "assisting" }, "t1", NAJIZ_SESSIONS).check).toBe("review");
  });
  it("unavailable for a listener not registered by name, never rejected", () => {
    expect(checkSession({ najizRef: "JD-4471-21002", date: "2026-11-26", role: "listener" }, "t1", NAJIZ_SESSIONS).check).toBe("unavailable");
  });
  it("unavailable when no record exists", () => {
    expect(checkSession({ najizRef: "XX-0", date: "2026-11-01", role: "assisting" }, "t1", NAJIZ_SESSIONS).check).toBe("unavailable");
  });
});

describe("plan gaps", () => {
  it("flags every year-one case type the office does not practise", () => {
    const gaps = planGaps(PLANS[0], OFFICES[0]).map((i) => i.caseType);
    expect(gaps).toEqual(["labor", "family", "criminal", "administrative"]);
  });
});

describe("licence passport", () => {
  it("shows 6 of 9 done for the main trainee, with year-one coverage in progress", () => {
    const cov = coverageSummary(t("t1"), PLANS[0], OFFICES[0], PLACEMENTS, [], REPORTS.filter((r) => r.traineeId === "t1"));
    const p = licencePassport(t("t1"), { reports: REPORTS, now, contractInQiwa: true, gosiActive: true, criminalRecordDone: true, coverage: cov });
    expect(p).toHaveLength(9);
    expect(p.filter((r) => r.status === "done")).toHaveLength(6);
    expect(p.find((r) => r.key === "coverage")?.status).toBe("in_progress");
  });
});

describe("risk score", () => {
  it("ranks the office with a referred trainee highest", () => {
    const scores = OFFICES.map((office) => riskScore({ office, trainees: TRAINEES, reports: REPORTS, justifications: [], contacts: [], inspections: INSPECTIONS, now }).score);
    expect(Math.max(...scores)).toBe(scores[1]);
  });
});

describe("two-year curriculum", () => {
  it("the main trainee is in year one (month 12) and an earlier starter is in year two", () => {
    expect(trainingYear(t("t1"), now)).toBe(1);
    expect(trainingYear(t("t2"), now)).toBe(2);
  });
  it("covers each year-one case type by the office, a placement, or flags it uncovered", () => {
    const cov = Object.fromEntries(yearOneCoverage(t("t1"), PLANS[0], OFFICES[0], PLACEMENTS).map((c) => [c.item.caseType, c.by]));
    expect(cov).toEqual({ commercial: "office", labor: "placement", family: "placement", criminal: "none", administrative: "placement" });
  });
  it("study alone never covers a case type", () => {
    const report = { ...REPORTS[0], study: [{ moduleId: "m1", planItemId: "i5", hours: 12, note: "" }] };
    const cov = coverageSummary(t("t3"), PLANS[0], OFFICES[0], [], [], [report]);
    expect(cov.covered).toBe(1);
    expect(cov.complete).toBe(false);
  });
  it("suggests only opted-in host offices in the same city with a free hosting place", () => {
    // pl4 (seed, 7 Dec) fills o5's third place; without it o5 has one free place.
    const base = PLACEMENTS.filter((p) => p.id !== "pl4");
    expect(hostOffices("criminal", "جدة", OFFICES, "o1", base).map((o) => o.id)).toEqual(["o2", "o5"]);
    expect(hostOffices("criminal", "جدة", OFFICES, "o1", PLACEMENTS).map((o) => o.id)).toEqual(["o2"]);
    const full = [...base, { ...PLACEMENTS[1], id: "x1" }, { ...PLACEMENTS[1], id: "x2" }];
    expect(hostOffices("criminal", "جدة", OFFICES, "o1", full).map((o) => o.id)).toEqual(["o2"]);
    const notOptedIn = OFFICES.map((o) => ({ ...o, hosting: undefined }));
    expect(hostOffices("criminal", "جدة", notOptedIn, "o1")).toEqual([]);
  });
  it("a proposed agreement is not coverage until all parties sign and the authority approves", () => {
    const p = { ...PLACEMENTS[0], id: "pc", planItemId: "i9", caseType: "criminal" as const, status: "proposed" as const,
      agreement: { home: true, host: true, trainee: false, conflictCleared: true } };
    expect(agreementReady(p)).toBe(false);
    expect(agreementReady({ ...p, agreement: { ...p.agreement, trainee: true } })).toBe(true);
    const crim = yearOneCoverage(t("t1"), PLANS[0], OFFICES[0], [...PLACEMENTS, p]).find((c) => c.item.caseType === "criminal")!;
    expect(crim.by).toBe("none");
    expect(crim.placement?.id).toBe("pc");
  });
  it("raises the risk of an office with an uncovered year-one trainee", () => {
    const base = { trainees: TRAINEES, reports: REPORTS, justifications: [], contacts: [], inspections: INSPECTIONS, now };
    const without = riskScore({ office: OFFICES[0], ...base }).score;
    const withRule = riskScore({ office: OFFICES[0], ...base, plans: PLANS, placements: PLACEMENTS }).score;
    expect(withRule).toBeGreaterThan(without);
  });
});
