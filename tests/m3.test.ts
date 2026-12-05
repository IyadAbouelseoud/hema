import { describe, expect, it } from "vitest";
import {
  analyzeCase, applyDecision, hoursStatement, integrityAlerts, relocationOptions,
  scoreOffice, signalsFromCases, triageComplaint, weeklyHours, zoneHistory,
} from "@/lib/engine";
import { COMPLAINTS, NETWORK_CASES, OFFICES, FAHD } from "@/lib/fixtures/network";
import { SARA, SARA_WEEK } from "@/lib/fixtures/sara";
import { SCENARIOS } from "@/lib/fixtures/scenarios";
import type { CaseFile, FactEvent, Office, OfficeDecision } from "@/lib/types";

const NOW = new Date("2026-12-05T00:00:00.000Z");
const source = { type: "attendance_log" as const, evidence: "documented" as const, attachmentIds: [] };
const attendance = (id: string, date: string, checkOut = true): FactEvent => ({
  id, kind: "attendance", date,
  attendance: { checkIn: `${date}T09:00:00Z`, ...(checkOut ? { checkOut: `${date}T15:00:00Z` } : {}), geo: "inside" },
  source, confirmedByUser: true,
});
const caseWith = (events: FactEvent[], extra: Partial<CaseFile> = {}): CaseFile => ({
  ...SARA, id: "m3-case", traineeAlias: "متدرب (افتراضي)", officeId: "off-ufuq",
  events, trainingPlan: ["صياغة المذكرات"], ...extra,
});
const emptyOffice: Office = {
  id: "empty", nameAr: "مكتب افتراضي", city: "جدة", practiceAreas: [],
  licenceRef: "LIC-TEST", capacity: 2, currentTrainees: 0, status: "active",
};
const decision = (outcome: OfficeDecision["outcome"], officeId = "empty"): OfficeDecision => ({
  id: outcome, officeId, outcome, decidedBy: "مسؤول افتراضي", decidedAt: "2026-12-01T10:00:00Z",
  rationaleAr: "قرار بشري بعد المراجعة", referralRouteIds: [],
});

describe("M3 v2 edge cases", () => {
  it("four attendance days are incomplete and do not create a short-hours finding", () => {
    const c = caseWith(["2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05"].map((d, i) => attendance(String(i), d)));
    expect(weeklyHours(c.events)[0].complete).toBe(false);
    expect(analyzeCase(c, NOW).findings.map((f) => f.code)).not.toContain("HOURS_BELOW_MIN");
  });
  it("an attendance day without check-out does not complete a five-day week", () => {
    const dates = ["2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05", "2026-11-06"];
    const c = caseWith(dates.map((d, i) => attendance(String(i), d, i !== 4)));
    expect(weeklyHours(c.events)[0].complete).toBe(false);
    expect(weeklyHours(c.events)[0].hours).toBe(24);
  });
  it("late payday without daysLate is described without inventing a delay", () => {
    const e: FactEvent = { id: "late", kind: "payday_confirmation", date: "2026-11-27",
      payday: { month: "2026-11", status: "late" }, source: { type: "payday_declaration", evidence: "statement", attachmentIds: [] }, confirmedByUser: true };
    const finding = analyzeCase(caseWith([e]), NOW).findings.find((f) => f.code === "PAY_LATE")!;
    expect(finding.message).toContain("تأخر");
    expect(finding.message).not.toContain("undefined");
    expect(finding.message).not.toMatch(/\d+ يوم/);
  });
  it("partial pay with no received amount never invents zero", () => {
    const e: FactEvent = { id: "partial", kind: "payday_confirmation", date: "2026-11-27",
      payday: { month: "2026-11", status: "partial", expectedAmount: 4000 },
      source: { type: "payday_declaration", evidence: "statement", attachmentIds: [] }, confirmedByUser: true };
    const finding = analyzeCase(caseWith([e]), NOW).findings.find((f) => f.code === "PAY_PARTIAL")!;
    expect(finding.message).toContain("لم يُحدَّد");
    expect(finding.message).not.toContain("0 من");
  });
  it("future pending reports are not overdue", () => {
    const e: FactEvent = { id: "future", kind: "daily_report", date: "2026-12-10",
      report: { inPlan: true, summaryAr: "تقرير افتراضي", signoff: { status: "pending" } },
      source: { type: "supervisor_signoff", evidence: "statement", attachmentIds: [] }, confirmedByUser: true };
    expect(analyzeCase(caseWith([e]), NOW).findings.map((f) => f.code)).not.toContain("REPORTS_UNSIGNED");
  });
  it("an empty training plan does not produce a coverage warning", () => {
    const reports = Array.from({ length: 12 }, (_, i): FactEvent => ({
      id: `r${i}`, kind: "daily_report", date: "2026-11-02",
      report: { inPlan: true, summaryAr: "تقرير", signoff: { status: "approved" } },
      source: { type: "supervisor_signoff", evidence: "documented", attachmentIds: [] }, confirmedByUser: true,
    }));
    expect(analyzeCase(caseWith(reports, { trainingPlan: [] }), NOW).findings.map((f) => f.code)).not.toContain("PLAN_COVERAGE_LOW");
  });
  it("an office with no data is provisional green 100 and explicitly labelled as unavailable evidence", () => {
    const signals = signalsFromCases("empty", [], [], undefined, NOW);
    const score = scoreOffice(signals, NOW);
    expect(score).toMatchObject({ score: 100, zone: "green", provisional: true });
    expect(score.reasonsAr.join(" ")).toContain("ليست تقييمًا موثوقًا");
  });
  it("an inspection workflow state alone is not a substantiated complaint", () => {
    const c = { ...COMPLAINTS[0], status: "inspection" as const };
    const signals = signalsFromCases(c.officeId, [], [c], undefined, NOW);
    expect(signals.complaintsSubstantiated).toBe(0);
  });
  it("a complaint cannot cite an event from another case", () => {
    const complaint = { ...COMPLAINTS[0], caseId: "another-case", eventIds: ["nov-trf"] };
    const result = triageComplaint(complaint, SARA, NOW);
    expect(result.evidence.documented).toBe(0);
    expect(result.recommendation).not.toBe("reject");
  });
  it("relocation returns an empty list when all green offices are full", () => {
    const full = OFFICES.map((o) => ({ ...o, currentTrainees: o.capacity }));
    const green = full.map((o) => ({ officeId: o.id, score: 90, zone: "green" as const, provisional: false,
      reasonsAr: [], components: [], computedAt: NOW.toISOString(), engineVersion: "test" }));
    expect(relocationOptions(SARA, full, green)).toEqual([]);
  });
  it("hours statement counts attendance as logged and only approved reports as signed", () => {
    const c = caseWith([
      ...SARA_WEEK.filter((e) => e.kind === "attendance"),
      ...SARA_WEEK.filter((e) => e.kind === "daily_report"),
    ]);
    const statement = hoursStatement(c, NOW);
    expect(statement.loggedHours).toBeGreaterThan(0);
    expect(statement.signedHours).toBe(27);
    expect(statement.planItemsCovered).toEqual(expect.arrayContaining(["صياغة المذكرات", "حضور الجلسات"]));
  });
  it("integrity alerts are neutral and include short weeks and returned reports", () => {
    const alerts = integrityAlerts([FAHD], NOW);
    expect(alerts.some((a) => a.type === "hours_and_reports")).toBe(true);
    expect(alerts.every((a) => !/مذنب|خالف|انتهاك/.test(a.messageAr))).toBe(true);
  });
  it("a human decision changes office status; recommendations do not", () => {
    expect(applyDecision(emptyOffice, decision("keep")).status).toBe("active");
    expect(applyDecision(emptyOffice, decision("improvement_plan")).status).toBe("improvement_plan");
    expect(applyDecision(emptyOffice, decision("suspend_training")).status).toBe("training_suspended");
    expect(applyDecision(emptyOffice, decision("remove_and_refer")).status).toBe("removed");
    expect(applyDecision(emptyOffice, decision("remove_and_refer", "different-office"))).toEqual(emptyOffice);
  });
  it("zone history contains human decisions in chronological order", () => {
    const history = zoneHistory("empty", [
      { ...decision("remove_and_refer"), decidedAt: "2026-12-03T10:00:00Z" },
      { ...decision("keep"), decidedAt: "2026-12-01T10:00:00Z" },
    ]);
    expect(history.map((x) => x.outcome)).toEqual(["keep", "remove_and_refer"]);
    expect(history[1].status).toBe("removed");
  });
  it("weeks below the minimum do not lower an office score", () => {
    const baseline = signalsFromCases("empty", [], [], undefined, NOW);
    const withTraineeSignal = { ...baseline, hoursBelowMinWeeks: 99 };
    expect(scoreOffice(withTraineeSignal, NOW).score).toBe(scoreOffice(baseline, NOW).score);
  });
  it("a complaint recommendation is always forward or ask-for-information, never rejection", () => {
    for (const complaint of COMPLAINTS) {
      const result = triageComplaint(complaint, undefined, NOW);
      expect(["forward", "ask_for_info"]).toContain(result.recommendation);
    }
  });
});


describe("named hard-rule invariants", () => {
  it("a return request never lowers a retained figure", () => {
    const scenario = SCENARIOS.find((x) => x.id === "S2")!;
    const ledger = analyzeCase(scenario.input, NOW).months[0];
    expect(ledger.retainedDocumented).toBe(4000);
    expect(ledger.requestedNotExecuted).toBe(3000);
  });
  it("an unlinked outgoing transfer is never counted as a return", () => {
    const scenario = SCENARIOS.find((x) => x.id === "S5")!;
    const ledger = analyzeCase(scenario.input, NOW).months[0];
    expect(ledger.returnedDocumented).toBe(0);
    expect(ledger.retainedDocumented).toBe(4000);
    expect(analyzeCase(scenario.input, NOW).findings.map((f) => f.code)).toContain("UNKNOWN_TRANSFER");
  });
  it("circumstantial evidence never enters the documented return total", () => {
    const scenario = SCENARIOS.find((x) => x.id === "S8")!;
    const ledger = analyzeCase(scenario.input, NOW).months[0];
    expect(ledger.returnedCircumstantial).toBe(3000);
    expect(ledger.returnedDocumented).toBe(0);
    expect(ledger.retainedDocumented).toBe(4000);
  });
  it("silence is never treated as a received-pay declaration", () => {
    const c = caseWith([]);
    const codes = analyzeCase(c, NOW).findings.map((f) => f.code);
    expect(codes).not.toContain("PAY_NOT_RECEIVED");
    expect(codes).not.toContain("PAY_LATE");
    expect(codes).not.toContain("PAY_PARTIAL");
  });
  it("red is only recommended with a serious inspection or substantiated complaint", () => {
    const baseline = signalsFromCases("empty", [], [], undefined, NOW);
    const poor = {
      ...baseline, monthsObserved: 2, documentedReturnMonths: 2,
      pay: { received: 0, late: 0, partial: 10, not_received: 0 },
      supervisionGapPct: 100, signedReportPct: 0, hoursOverLimitWeeks: 10,
    };
    const unsupported = scoreOffice(poor, NOW);
    expect(unsupported.zone).not.toBe("red");
    const inspected = scoreOffice({ ...poor, inspection: "serious" }, NOW);
    expect(inspected.zone).toBe("red");
    const substantiated = scoreOffice({ ...poor, complaintsSubstantiated: 1 }, NOW);
    expect(substantiated.zone).toBe("red");
  });
});


describe("weekly attendance and source details", () => {
  it("duplicate attendance records on one date do not inflate hours or make five distinct days", () => {
    const dates = ["2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05"];
    const events = dates.flatMap((d, i) => [attendance(`a${i}`, d), ...(i === 0 ? [attendance("duplicate", d)] : [])]);
    const week = weeklyHours(events)[0];
    expect(week.complete).toBe(false);
    expect(week.hours).toBe(24);
    expect(week.eventIds).not.toContain("duplicate");
  });
  it("hours statement does not double count duplicate attendance dates", () => {
    const events = [
      attendance("day-one", "2026-11-02"),
      attendance("day-one-duplicate", "2026-11-02"),
      attendance("day-two", "2026-11-03"),
    ];
    expect(hoursStatement(caseWith(events), NOW).loggedHours).toBe(12);
  });
  it("prefers a completed attendance record over an incomplete duplicate on the same date", () => {
    const events = [
      attendance("first-incomplete", "2026-11-02", false),
      attendance("completed-duplicate", "2026-11-02"),
      attendance("day-two", "2026-11-03"),
    ];
    const week = weeklyHours(events)[0];
    expect(week.hours).toBe(12);
    expect(week.eventIds).toContain("completed-duplicate");
    expect(week.eventIds).not.toContain("first-incomplete");
  });
  it("a week below the minimum is an alert only after five completed distinct days", () => {
    const c = caseWith(["2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05"].map((d, i) => attendance(String(i), d)));
    expect(integrityAlerts([c], NOW)).toEqual([]);
  });
  it("a returned report alert includes the report event as its source", () => {
    const report: FactEvent = {
      id: "returned-report", kind: "daily_report", date: "2026-11-04",
      report: { inPlan: true, summaryAr: "تقرير افتراضي", signoff: { status: "returned" } },
      source: { type: "supervisor_signoff", evidence: "statement", attachmentIds: [] }, confirmedByUser: true,
    };
    const alerts = integrityAlerts([caseWith([report])], NOW);
    expect(alerts[0].eventIds).toContain("returned-report");
  });
});


describe("Sara office score explanation", () => {
  it("keeps the v2 score breakdown stable and each component names its source", () => {
    const signals = signalsFromCases("off-ufuq", NETWORK_CASES, COMPLAINTS, undefined, NOW);
    const score = scoreOffice(signals, NOW);
    expect(score).toMatchObject({ score: 51, zone: "yellow", provisional: false });
    expect(score.components.map((c) => [c.key, c.value])).toEqual([
      ["pay", 63], ["retention", 0], ["supervision", 50], ["hours", 80], ["complaints", 100],
    ]);
    expect(score.components.every((c) => c.noteAr.includes("المصدر:"))).toBe(true);
    expect(score.reasonsAr.join(" ")).not.toMatch(/مذنب|خالف|انتهاك/);
  });
});
