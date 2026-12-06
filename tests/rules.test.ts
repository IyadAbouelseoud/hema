import { describe, expect, it } from "vitest";
import { checkSession, escalation, lastDueMonth, licencePassport, planGaps, riskScore, REFERRAL_MONTHS } from "@/lib/domain/rules";
import { CONFIDENTIAL, INSPECTIONS, NAJIZ_SESSIONS, OFFICES, PLANS, REPORTS, TRAINEES } from "@/lib/data/seed";
import { initialData, officeView } from "@/lib/store";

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
  it("flags labour and family for an office that does not practise them", () => {
    const gaps = planGaps(PLANS[0], OFFICES[0]).map((i) => i.caseType);
    expect(gaps).toEqual(["labor", "family"]);
  });
});

describe("licence passport", () => {
  it("shows 6 of 8 done for the main trainee", () => {
    const p = licencePassport(t("t1"), { reports: REPORTS, now, contractInQiwa: true, gosiActive: true, criminalRecordDone: true });
    expect(p).toHaveLength(8);
    expect(p.filter((r) => r.status === "done")).toHaveLength(6);
  });
});

describe("risk score", () => {
  it("ranks the office with a referred trainee and an open confidential report highest", () => {
    const scores = OFFICES.map((office) => riskScore({ office, trainees: TRAINEES, reports: REPORTS, justifications: [], contacts: [], confidential: CONFIDENTIAL, inspections: INSPECTIONS, now }).score);
    expect(Math.max(...scores)).toBe(scores[1]);
  });
});

describe("confidentiality", () => {
  it("the office view never contains confidential reports", () => {
    const view = officeView(initialData());
    expect("confidential" in view).toBe(false);
    expect(JSON.stringify(view)).not.toContain(CONFIDENTIAL[0].text);
  });
});
