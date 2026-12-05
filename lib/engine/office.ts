import type { Analysis, CaseFile, Complaint, Office, OfficeDecision, OfficeScore, OfficeSignals, PayStatus, RelocationOption, ScoreComponent, Zone } from "@/lib/types";
import { analyzeCase, weeklyHours } from "./analyze";
import { ENGINE_VERSION, RULES } from "./rules";

// Office fairness score «مؤشر عدالة التدريب» (blueprint-v2 §5). Pure. Uses CONFIRMED facts only.
// The score RECOMMENDS a zone; only a human OfficeDecision changes an office's status.

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

/** Aggregate anonymised signals for one office from its trainees' case files and complaints. */
export function signalsFromCases(officeId: string, cases: CaseFile[], complaints: Complaint[], inspection?: OfficeSignals["inspection"], now: Date = new Date()): OfficeSignals {
  const mine = cases.filter((c) => c.officeId === officeId);
  const analyses: Analysis[] = mine.map((c) => analyzeCase(c, now));
  const pay: Record<PayStatus, number> = { received: 0, late: 0, partial: 0, not_received: 0 };
  let reports = 0, signed = 0, below = 0, over = 0;
  const months = new Set<string>();
  for (const c of mine) {
    const ev = c.events.filter((e) => e.confirmedByUser);
    for (const e of ev) {
      if (e.kind === "payday_confirmation" && e.payday) { pay[e.payday.status] += 1; months.add(e.payday.month); }
      if (e.kind === "salary_deposit") months.add(e.month ?? e.date.slice(0, 7));
      if (e.kind === "daily_report" && e.report) { reports += 1; if (e.report.signoff.status === "approved") signed += 1; }
    }
    for (const w of weeklyHours(ev)) { if (w.complete && w.hours < RULES.WEEKLY_HOURS_MIN) below += 1; if (w.hours > RULES.WEEKLY_HOURS_LIMIT) over += 1; }
  }
  const gaps = analyses.map((a) => a.supervisionGapPct).filter((x): x is number => x !== null);
  const mineComplaints = complaints.filter((k) => k.officeId === officeId);
  return {
    officeId, traineeCount: mine.length, monthsObserved: months.size, pay,
    documentedReturnMonths: analyses.reduce((n, a) => n + a.findings.filter((f) => f.code === "RETAINED_BELOW_REGISTERED" && f.severity === "high").length, 0),
    supervisionGapPct: gaps.length ? Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length) : null,
    signedReportPct: reports ? Math.round((signed / reports) * 100) : null,
    hoursOverLimitWeeks: over, hoursBelowMinWeeks: below,
    // The frozen Complaint contract has no substantiation outcome. Do not infer proof from workflow status.
    // Keep this at zero until M6 approves an explicit human finding in the contract.
    complaintsSubstantiated: 0,
    complaintsOpen: mineComplaints.filter((k) => !["decided", "closed", "draft"].includes(k.status)).length,
    inspection,
  };
}

/** 0–100 score with explained components, and the recommended zone. */
export function scoreOffice(s: OfficeSignals, now: Date = new Date()): OfficeScore {
  const W = RULES.SCORE_WEIGHTS;
  const payTotal = s.pay.received + s.pay.late + s.pay.partial + s.pay.not_received;
  const payV = payTotal ? (s.pay.received + 0.5 * s.pay.late) / payTotal * 100 : 100;
  const retentionV = s.monthsObserved ? 100 - (s.documentedReturnMonths / s.monthsObserved) * 100 : 100;
  const supV = (() => {
    const gap = s.supervisionGapPct === null ? 100 : 100 - s.supervisionGapPct;
    const sig = s.signedReportPct ?? 100;
    return (gap + sig) / 2;
  })();
  // Weeks below the training minimum are a TRAINEE-integrity signal (shown to supervisor/admin), not counted against the office.
  const hoursV = 100 - Math.min(100, s.hoursOverLimitWeeks * 20);
  const complaintsV = 100 - Math.min(100, s.complaintsSubstantiated * 50);

  const components: ScoreComponent[] = [
    { key: "pay", labelAr: "انتظام الأجر (إقرارات المتدربين)", weight: W.pay, value: clamp(payV), noteAr: payTotal ? `${s.pay.received} من ${payTotal} إقرار «استلمت كاملًا»؛ المصدر: إقرارات استلام الأجر المؤكدة` : "لا توجد إقرارات أجر مؤكدة؛ المصدر: سجل الإقرارات" },
    { key: "retention", labelAr: "بقاء الأجر مع المتدرب", weight: W.retention, value: clamp(retentionV), noteAr: `${s.documentedReturnMonths} شهر بإرجاع موثّق من ${s.monthsObserved}؛ المصدر: تحليل ملفات المتدربين المؤكدة` },
    { key: "supervision", labelAr: "الإشراف وخطة التدريب", weight: W.supervision, value: clamp(supV), noteAr: `فجوة الإشراف ${s.supervisionGapPct ?? "—"}% · تقارير معتمدة ${s.signedReportPct ?? "—"}%؛ المصدر: المهام والتقارير المعتمدة` },
    { key: "hours", labelAr: "ساعات التدريب", weight: W.hours, value: clamp(hoursV), noteAr: `${s.hoursOverLimitWeeks} أسبوع فوق الحد الأعلى؛ المصدر: سجلات الحضور المؤكدة` },
    { key: "complaints", labelAr: "شكاوى ثبتت بعد المراجعة البشرية", weight: W.complaints, value: clamp(complaintsV), noteAr: `${s.complaintsSubstantiated} شكوى ثبتت بقرار بشري؛ المصدر: قرارات الشكاوى البشرية` },
  ];
  const totalW = components.reduce((a, c) => a + c.weight, 0);
  let score = clamp(components.reduce((a, c) => a + c.value * c.weight, 0) / totalW);
  if (s.inspection === "serious") score = Math.min(score, RULES.ZONE_YELLOW_MIN - 1);
  if (s.inspection === "needs_improvement") score = Math.min(score, RULES.ZONE_GREEN_MIN - 1);

  const provisional = s.traineeCount < RULES.SCORE_MIN_TRAINEES || s.monthsObserved < RULES.SCORE_MIN_MONTHS;
  const reasonsAr: string[] = components.filter((c) => c.value < 75).map((c) => `${c.labelAr}: ${c.noteAr}`);
  let zone: Zone = score >= RULES.ZONE_GREEN_MIN ? "green" : score >= RULES.ZONE_YELLOW_MIN ? "yellow" : "red";
  // Due process: red needs human-verified evidence (inspection or substantiated complaint). Otherwise cap at yellow → inspection.
  if (zone === "red" && s.inspection !== "serious" && s.complaintsSubstantiated === 0) {
    zone = "yellow"; reasonsAr.push("المؤشر منخفض لكن لا يوجد تحقق بشري بعد — يُحال إلى زيارة ميدانية قبل أي قرار");
  }
  if (provisional) reasonsAr.push("مؤشر مؤقت: البيانات قليلة (حماية لهوية المتدربين في المكاتب الصغيرة)");
  if (payTotal === 0 && s.monthsObserved === 0 && s.supervisionGapPct === null && s.signedReportPct === null) {
    reasonsAr.push("لا توجد بيانات كافية عن المكتب؛ الدرجة الخضراء 100 افتراضية وليست تقييمًا موثوقًا");
  }
  return { officeId: s.officeId, score, zone, provisional, reasonsAr, components, computedAt: now.toISOString(), engineVersion: ENGINE_VERSION };
}

/** Green offices with free seats, ranked: same city, shared practice area, then score. The trainee chooses; nothing is auto-assigned. */
export function relocationOptions(trainee: Pick<CaseFile, "officeId" | "city" | "practiceAreas">, offices: Office[], scores: OfficeScore[], limit = 3): RelocationOption[] {
  const byId = new Map(scores.map((s) => [s.officeId, s]));
  return offices
    .filter((o) => o.id !== trainee.officeId && o.status === "active" && o.capacity - o.currentTrainees > 0)
    .map((o) => ({ o, s: byId.get(o.id) }))
    .filter((x): x is { o: Office; s: OfficeScore } => !!x.s && x.s.zone === "green")
    .map(({ o, s }) => {
      const reasons: string[] = [];
      const sameCity = !!trainee.city && o.city === trainee.city;
      const shared = o.practiceAreas.filter((p) => trainee.practiceAreas?.includes(p));
      if (sameCity) reasons.push(`في نفس المدينة (${o.city})`);
      if (shared.length) reasons.push(`مجالات مشتركة: ${shared.join("، ")}`);
      reasons.push(`مؤشر العدالة ${s.score}`);
      const rank = (sameCity ? 1000 : 0) + shared.length * 100 + s.score;
      return { rank, opt: { officeId: o.id, score: s.score, zone: s.zone, seatsLeft: o.capacity - o.currentTrainees, matchReasonsAr: reasons } };
    })
    .sort((a, b) => b.rank - a.rank)
    .slice(0, limit)
    .map((x) => x.opt);
}


/** Apply a human decision. A score/zone recommendation alone never changes status. */
export function applyDecision(office: Office, decision: OfficeDecision): Office {
  if (decision.officeId !== office.id) return office;
  const statusByOutcome: Record<OfficeDecision["outcome"], Office["status"]> = {
    keep: "active",
    improvement_plan: "improvement_plan",
    suspend_training: "training_suspended",
    remove_and_refer: "removed",
  };
  const status = statusByOutcome[decision.outcome];
  return { ...office, status };
}

/** Decision history for one office, in chronological order.
 * Zones remain recommendations; this history records human decisions and resulting statuses.
 */
export function zoneHistory(officeId: string, decisions: OfficeDecision[]): {
  decisionId: string;
  decidedAt: string;
  outcome: OfficeDecision["outcome"];
  status: Office["status"];
  decidedBy: string;
  rationaleAr: string;
}[] {
  const statusByOutcome: Record<OfficeDecision["outcome"], Office["status"]> = {
    keep: "active",
    improvement_plan: "improvement_plan",
    suspend_training: "training_suspended",
    remove_and_refer: "removed",
  };
  const statusFor = (outcome: OfficeDecision["outcome"]): Office["status"] => statusByOutcome[outcome];
  return decisions
    .filter((d) => d.officeId === officeId)
    .slice()
    .sort((a, b) => a.decidedAt.localeCompare(b.decidedAt))
    .map((d) => ({
      decisionId: d.id, decidedAt: d.decidedAt, outcome: d.outcome,
      status: statusFor(d.outcome), decidedBy: d.decidedBy, rationaleAr: d.rationaleAr,
    }));
}
