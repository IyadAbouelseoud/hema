// Pure rules. No React, no window, no Date.now(): pass `now`. Thresholds live ONLY here.
import type {
  InspectionOutcome, ReportStatus, SessionRole, TaskStatus, LicenceStep, Seat, Supervisor, ExperienceEntry,
  Contact, Justification, LearningModule, ConflictEntry, ConflictRegister, ThreadKind, LicenceRequirement, MonthlyReport, Office, Plan, PlanItem,
  PracticeArea, SessionCheck, SessionClaim, SourceKey, Task, Trainee, EscalationStage, Inspection, Placement,
  Role, RequestCategory, RequestStatus, CircularAudience,
} from "./types";

// ── Thresholds ──────────────────────────────────────────────────────────────
export const REPORT_DUE_DAY = 10;         // a month's report is due by the 10th of the next month
export const REFERRAL_MONTHS = 3;         // team rule: 3 months with no report, contact or justification → referred
export const RISK_INSPECT_AT = 60;        // risk score at which an office is suggested for a visit
export const MIN_HOURS_WEEK = 30;         // Sept 2025 ministerial decision (Art. 32 minimum)
export const YEAR_ONE_MONTHS = 12;        // proposed: year one covers every case type in the plan, practically
export const SPECIALIZATION_PICK_MONTH = 9; // proposed: the trainee picks the year-two specialization from month 9
export const UNCOVERED_POINTS = 10;       // risk points per year-one trainee with a case type that has no coverage
export const PLACEMENT_MAX_MONTHS = 2;    // proposed: a supplementary placement lasts up to two months per case type
export const CLINIC_ID = "sba-clinic";    // fallback host when no office in the city opts in: the authority's legal-aid clinic
export const CLINIC_NAME = "عيادة المساعدة القانونية بالهيئة";

// ── Labels (one wording everywhere) ─────────────────────────────────────────
export const SOURCE_LABEL: Record<SourceKey, string> = {
  najiz: "ناجز", moj: "وزارة العدل", sba: "الهيئة السعودية للمحامين", jtc: "مركز التدريب العدلي",
  qiwa: "قوى", gosi: "التأمينات الاجتماعية", mudad: "مُدد", muwathiq: "موثّق", mueen: "مُعين", bunyan: "مِراس",
};

export const AREA_LABEL: Record<PracticeArea, string> = {
  commercial: "التجاري", labor: "العمالي", family: "الأحوال الشخصية", criminal: "الجزائي",
  administrative: "الإداري", real_estate: "العقاري", enforcement: "التنفيذ", general: "العام",
};

export const SESSION_CHECK_LABEL: Record<SessionCheck, string> = {
  confirmed: "حضور مؤكَّد", review: "تحتاج مراجعة", unavailable: "بيانات التحقق غير متاحة",
};

export const ESCALATION_LABEL: Record<EscalationStage, string> = {
  on_track: "منتظم", late: "تقرير متأخر", justification_requested: "طُلب تبرير", paused: "تبرير مقدَّم", referred: "مُحال للهيئة",
};

export const REPORT_STATUS_LABEL: Record<ReportStatus, string> = {
  draft: "مسودة", submitted: "بانتظار اعتماد المشرف", approved: "معتمد", returned: "أُعيد بملاحظة",
};

export const TASK_STATUS_LABEL: Record<TaskStatus, string> = { assigned: "مسندة", in_progress: "قيد العمل", done: "بانتظار الاعتماد", approved: "معتمدة" };

export const SESSION_ROLE_LABEL: Record<SessionRole, string> = { listener: "مستمع", assisting: "مساعد", pleading: "مترافع" };

export const OUTCOME_LABEL: Record<InspectionOutcome, string> = { compliant: "ملتزم", notes: "ملاحظات", follow_up: "يحتاج متابعة" };

// ── Months ──────────────────────────────────────────────────────────────────
const AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
export const monthKey = (d: Date) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
export const monthLabel = (m: string) => { const [y, mm] = m.split("-").map(Number); return `${AR_MONTHS[mm - 1]} ${y}`; };
export const monthName = (m: string) => AR_MONTHS[Number(m.split("-")[1]) - 1];
/** "2026-11-09" or a full ISO time → «9 نوفمبر 2026» (Western digits). */
export const dateLabel = (iso: string) => { const [y, mm, d] = iso.slice(0, 10).split("-").map(Number); return `${d} ${AR_MONTHS[mm - 1]} ${y}`; };
export const isoDay = (d: Date) => d.toISOString().slice(0, 10);
export function addMonths(m: string, n: number): string {
  const [y, mm] = m.split("-").map(Number);
  const d = new Date(Date.UTC(y, mm - 1 + n, 1));
  return monthKey(d);
}

/** The latest month whose report is already due at `now`. */
export function lastDueMonth(now: Date): string {
  const cur = monthKey(now);
  return now.getUTCDate() > REPORT_DUE_DAY ? addMonths(cur, -1) : addMonths(cur, -2);
}

/** Months the trainee owes a report for, oldest first. */
export function dueMonths(trainee: Trainee, now: Date): string[] {
  if (!trainee.startDate) return [];
  const out: string[] = [];
  let m = trainee.startDate.slice(0, 7);
  const last = lastDueMonth(now);
  while (m <= last) { out.push(m); m = addMonths(m, 1); }
  return out;
}

// ── Escalation ladder ───────────────────────────────────────────────────────
export function escalation(
  trainee: Trainee, reports: MonthlyReport[], justifications: Justification[], contacts: Contact[], now: Date,
): { stage: EscalationStage; silentMonths: number; missing: string[] } {
  const months = dueMonths(trainee, now);
  const sent = new Set(reports.filter((r) => r.traineeId === trainee.id && r.status !== "draft").map((r) => r.month));
  const justified = new Set(justifications.filter((j) => j.traineeId === trainee.id).map((j) => j.month));
  const contacted = new Set(contacts.filter((c) => c.traineeId === trainee.id).map((c) => c.at.slice(0, 7)));
  const missing = months.filter((m) => !sent.has(m));
  let silent = 0;
  for (let i = months.length - 1; i >= 0; i--) {
    const m = months[i];
    if (sent.has(m) || justified.has(m) || contacted.has(m) || contacted.has(addMonths(m, 1))) break;
    silent++;
  }
  const latest = months.at(-1);
  let stage: EscalationStage = "on_track";
  if (latest && !sent.has(latest)) {
    if (justified.has(latest)) stage = "paused";
    else if (silent >= REFERRAL_MONTHS) stage = "referred";
    else if (silent === 2) stage = "justification_requested";
    else stage = "late";
  }
  return { stage, silentMonths: silent, missing };
}

// ── Najiz session check (three states, never a rejection) ───────────────────
export interface NajizSessionRecord {
  ref: string;
  date: string;
  court: string;
  attendees: { traineeId: string; capacity: "assisting" | "pleading" }[];
}

export function checkSession(claim: Pick<SessionClaim, "najizRef" | "date" | "role">, traineeId: string, records: NajizSessionRecord[]):
  { check: SessionCheck; note: string } {
  const rec = records.find((r) => r.ref === claim.najizRef);
  if (!rec) return { check: "unavailable", note: "لا يوجد سجل متاح لهذه الجلسة. أضف توضيحًا أو إثباتًا من المشرف." };
  const mine = rec.attendees.find((a) => a.traineeId === traineeId);
  if (!mine) {
    return claim.role === "listener"
      ? { check: "unavailable", note: "الجلسة موجودة، لكن الحضور بصفة مستمع لا يُسجَّل بالاسم. أضف توضيحًا." }
      : { check: "review", note: "الجلسة موجودة ولا يظهر اسمك ضمن الحضور. ستراجعها الهيئة." };
  }
  if (rec.date !== claim.date) return { check: "review", note: `تاريخ الجلسة في ناجز ${rec.date}، وفي التقرير ${claim.date}.` };
  if (claim.role !== "listener" && mine.capacity !== claim.role) return { check: "review", note: "صفة المشاركة تختلف عن السجل." };
  return { check: "confirmed", note: "سجل مطابق في ناجز." };
}

// ── Two-year curriculum ─────────────────────────────────────────────────────
/** 1-based month of training at `now` (0 before the start). */
export function trainingMonth(t: Trainee, now: Date): number {
  if (!t.startDate) return 0;
  const [y, m] = t.startDate.split("-").map(Number);
  return (now.getUTCFullYear() - y) * 12 + (now.getUTCMonth() + 1 - m) + 1;
}
export const trainingYear = (t: Trainee, now: Date): 1 | 2 => (trainingMonth(t, now) <= YEAR_ONE_MONTHS ? 1 : 2);
export const YEAR_LABEL: Record<1 | 2, string> = { 1: "السنة الأولى: التأسيس الشامل", 2: "السنة الثانية: التخصص" };

export type CoverageBy = "office" | "placement" | "none";
/**
 * Year-one case types and who covers each one practically: the office itself, an authority placement, or nobody yet.
 * `short` marks a placement whose period ended before the case count was reached: it needs another period, it is not complete.
 */
export function yearOneCoverage(t: Trainee, plan: Plan, office: Office, placements: Placement[], done?: Record<string, number>) {
  return plan.items.filter((i) => i.year === 1 && i.caseType).map((item) => {
    if (office.practiceAreas.includes(item.caseType!)) return { item, by: "office" as CoverageBy, short: false };
    // The newest agreement for this case type wins: a follow-up period replaces one that ended short.
    const placement = placements.filter((p) => p.traineeId === t.id && p.planItemId === item.id).sort((a, b) => b.from.localeCompare(a.from))[0];
    const short = !!placement && placement.status === "done" && done !== undefined && (done[item.id] ?? 0) < item.requiredCount;
    // A proposed agreement is not coverage yet: it counts only once all three parties consent and the conflict check clears.
    return { item, by: (placement && placement.status !== "proposed" ? "placement" : "none") as CoverageBy, placement, short };
  });
}

/** An agreement is ready for the authority's approval once all three parties consent and the conflict check clears. */
export const agreementReady = (p: Placement) =>
  !!p.agreement && p.agreement.home && p.agreement.host && p.agreement.trainee && p.agreement.conflictCleared;

/** Visiting trainees an office hosts now (proposed, scheduled or active). */
export const hostLoad = (officeId: string, placements: Placement[]) =>
  placements.filter((p) => p.hostOfficeId === officeId && p.status !== "done").length;

/** Offices in the same city that practise the case type, opted in to host, and have a free hosting place. */
export const hostOffices = (caseType: PracticeArea, city: string, offices: Office[], exclude?: string, placements: Placement[] = []) =>
  offices.filter((o) => o.id !== exclude && o.city === city && o.practiceAreas.includes(caseType)
    && !!o.hosting && hostLoad(o.id, placements) < o.hosting.capacity);

/** Every office in the city that practises the case type, with whether it can host now, from when, or has not opted in. */
export type HostStatus = "available" | "full" | "not_hosting";
export function hostCandidates(caseType: PracticeArea, city: string, offices: Office[], exclude: string | undefined, placements: Placement[], today: string) {
  const rank: Record<HostStatus, number> = { available: 0, full: 1, not_hosting: 2 };
  return offices.filter((o) => o.id !== exclude && o.city === city && o.practiceAreas.includes(caseType)).map((o) => {
    const load = hostLoad(o.id, placements);
    const status: HostStatus = !o.hosting ? "not_hosting" : load < o.hosting.capacity ? "available" : "full";
    // A full host frees a place the day after its earliest running agreement ends.
    const ends = placements.filter((p) => p.hostOfficeId === o.id && p.status !== "done").map((p) => p.to).sort();
    const freesAt = status === "full" && ends[0] ? isoDay(new Date(new Date(`${ends[0]}T12:00:00Z`).getTime() + 864e5)) : status === "available" ? today : undefined;
    return { office: o, status, load, capacity: o.hosting?.capacity ?? 0, freesAt };
  }).sort((a, b) => rank[a.status] - rank[b.status] || (a.freesAt ?? "9").localeCompare(b.freesAt ?? "9"));
}

/** Months left in year one after the current month (0 in the last month). */
export const yearOneMonthsLeft = (t: Trainee, now: Date) => Math.max(0, YEAR_ONE_MONTHS - trainingMonth(t, now));
/** Last day of year one. */
export function yearOneEnd(t: Trainee): string {
  if (!t.startDate) return "";
  const [y, m] = t.startDate.split("-").map(Number);
  return isoDay(new Date(Date.UTC(y, m - 1 + YEAR_ONE_MONTHS, 0)));
}

/**
 * Conflict check for a host office: each of its open matters against the home office's clients.
 * A match is only «potential»: the host office decides, and the trainee is kept away from the matter when in doubt.
 */
export function conflictCheck(hostCases: { ref: string; court: string; caseType: PracticeArea; client: string; opponent: string }[], homeClients: string[]): ConflictEntry[] {
  return hostCases.map((c, i) => {
    const opp = homeClients.includes(c.opponent);
    const cli = homeClients.includes(c.client);
    return {
      id: `c${i + 1}`, caseRef: c.ref, court: c.court, caseType: c.caseType, hostClient: c.client, opponent: c.opponent,
      match: opp || cli ? "potential" : "none",
      reason: opp ? "الخصم عميل لدى المكتب الأصلي" : cli ? "الموكّل عميل لدى المكتب الأصلي أيضًا" : undefined,
    };
  });
}
/** The register clears once every potential match has a resolution. */
export const conflictResolved = (r?: ConflictRegister) => !!r && r.entries.every((e) => e.match === "none" || !!e.resolution);

// ── Correspondence (added 7 Dec, UX pass 2) ─────────────────────────────────
export const JUSTIFY_DAYS = 7;            // a justification is requested within 7 days
export const JUSTIFY_REASONS = ["ظرف صحي", "ظرف عائلي", "سفر أو انتقال", "لم تُسند لي مهام", "خلاف مع المكتب", "سبب آخر"];
export const EVIDENCE_TYPES = ["إفادة حضور من الدائرة", "إقرار المشرف بالحضور", "محضر الجلسة", "مستند آخر"];
export const THREAD_KIND_LABEL: Record<ThreadKind, string> = { justification: "طلب تبرير", evidence: "طلب إثبات", agreement: "اتفاقية", general: "رسالة" };

export const hostName = (p: Placement, offices: Office[]) =>
  p.hostOfficeId === CLINIC_ID ? CLINIC_NAME : offices.find((o) => o.id === p.hostOfficeId)?.name ?? "";

// ── Plan progress and gaps ──────────────────────────────────────────────────
export function planProgress(plan: Plan, tasks: Task[], reports: MonthlyReport[]) {
  return plan.items.map((item) => {
    // A task counts once the trainee hands it in (done) or the supervisor approves it.
    const fromTasks = tasks.filter((t) => t.planItemId === item.id && (t.status === "done" || t.status === "approved")).length;
    const fromSessions = reports.flatMap((r) => r.sessions).filter((s) => s.planItemId === item.id && s.check === "confirmed").length;
    const studyHours = reports.flatMap((r) => r.study).filter((s) => s.planItemId === item.id).reduce((a, s) => a + s.hours, 0);
    // Study counts only toward hour-based items: a case type is covered by practice, never by a course.
    const fromStudy = item.unit === "ساعة" ? studyHours : 0;
    const done = Math.min(item.requiredCount, fromTasks + fromSessions + fromStudy);
    return { item, done, pct: Math.round((done / item.requiredCount) * 100), countedViaStudy: fromStudy > 0 };
  });
}

/** Year-one case types the office does not practise: covered by an authority placement, never by study alone. */
export function planGaps(plan: Plan, office: Office): PlanItem[] {
  return plan.items.filter((i) => i.year === 1 && i.caseType && !office.practiceAreas.includes(i.caseType));
}

export function recommendModules(gaps: PlanItem[], catalogue: LearningModule[]) {
  return gaps.map((item) => ({ item, modules: catalogue.filter((m) => m.caseType === item.caseType) }));
}

/** Year-one coverage summary for the licence passport: covered = has practice; complete = every case type reached its count. */
export function coverageSummary(t: Trainee, plan: Plan, office: Office, placements: Placement[], tasks: Task[], reports: MonthlyReport[]) {
  const prog = planProgress(plan, tasks, reports);
  const cov = yearOneCoverage(t, plan, office, placements);
  const complete = cov.every((c) => (prog.find((p) => p.item.id === c.item.id)?.done ?? 0) >= c.item.requiredCount);
  return { covered: cov.filter((c) => c.by !== "none").length, total: cov.length, complete };
}

// ── Office risk score (recommendation only; a human inspection decides) ─────
export function riskScore(ctx: {
  office: Office; trainees: Trainee[]; reports: MonthlyReport[]; justifications: Justification[]; contacts: Contact[];
  inspections: Inspection[]; now: Date; plans?: Plan[]; placements?: Placement[];
}): { score: number; factors: { label: string; points: number }[] } {
  const mine = ctx.trainees.filter((t) => t.officeId === ctx.office.id);
  const factors: { label: string; points: number }[] = [];
  const esc = mine.map((t) => escalation(t, ctx.reports, ctx.justifications, ctx.contacts, ctx.now));
  const referred = esc.filter((e) => e.stage === "referred").length;
  const late = esc.filter((e) => e.stage === "late" || e.stage === "justification_requested").length;
  if (referred) factors.push({ label: `${referred === 1 ? "متدرب مُحال" : `${referred} متدربين مُحالين`} بعد ${REFERRAL_MONTHS} أشهر دون تقرير`, points: 35 * referred });
  if (late) factors.push({ label: late === 1 ? "تقرير متأخر واحد" : `${late} تقارير متأخرة`, points: 10 * late });
  const sessions = ctx.reports.filter((r) => mine.some((t) => t.id === r.traineeId)).flatMap((r) => r.sessions);
  const unverified = sessions.filter((s) => s.check && s.check !== "confirmed").length;
  if (sessions.length && unverified / sessions.length > 0.4) factors.push({ label: "أكثر من 40% من الجلسات غير مؤكدة", points: 15 });
  if (ctx.plans && ctx.placements) {
    const uncovered = mine.filter((t) => {
      const plan = ctx.plans!.find((p) => p.id === t.planId);
      return plan && trainingYear(t, ctx.now) === 1 && yearOneCoverage(t, plan, ctx.office, ctx.placements!).some((c) => c.by === "none");
    }).length;
    if (uncovered) factors.push({ label: `${uncovered === 1 ? "متدرب" : `${uncovered} متدربين`} في السنة الأولى دون تغطية كل أنواع القضايا`, points: UNCOVERED_POINTS * uncovered });
  }
  const last = ctx.inspections.filter((i) => i.officeId === ctx.office.id && i.status === "done").sort((a, b) => b.date.localeCompare(a.date))[0];
  if (last?.outcome === "follow_up") factors.push({ label: "آخر زيارة تطلّبت متابعة", points: 20 });
  if (last?.outcome === "compliant") factors.push({ label: "آخر زيارة: ملتزم", points: -10 });
  const score = Math.max(0, Math.min(100, factors.reduce((a, f) => a + f.points, 0)));
  return { score, factors };
}

// ── Licence passport ────────────────────────────────────────────────────────
export function licencePassport(t: Trainee, ctx: {
  reports: MonthlyReport[]; now: Date; contractInQiwa: boolean; gosiActive: boolean; criminalRecordDone: boolean;
  coverage?: { covered: number; total: number; complete: boolean };
}): LicenceRequirement[] {
  const owed = dueMonths(t, ctx.now);
  const approved = ctx.reports.filter((r) => r.traineeId === t.id && r.status === "approved").length;
  const monthsTrained = owed.length;
  const req = (key: string, title: string, source: SourceKey, status: LicenceRequirement["status"], detail: string): LicenceRequirement => ({ key, title, source, status, detail });
  return [
    req("najiz_registration", "تسجيل المتدرب لدى المشرف", "najiz", t.najizRegisteredAt ? "done" : "missing",
      t.najizRegisteredAt ? `مسجّل منذ ${dateLabel(t.najizRegisteredAt)}` : "يسجّلك المشرف خلال 5 أيام من التعاقد"),
    req("contract", "عقد العمل موثّق", "qiwa", ctx.contractInQiwa ? "done" : "missing", ctx.contractInQiwa ? "عقد ساري" : "لم يظهر عقد ساري"),
    req("gosi", "التسجيل في التأمينات الاجتماعية", "gosi", ctx.gosiActive ? "done" : "missing", ctx.gosiActive ? "اشتراك نشط" : "لا يوجد اشتراك"),
    req("plan", "خطة تدريب معتمدة من الهيئة", "sba", t.planId ? "done" : "missing", t.planId ? "معتمدة" : "بانتظار الخطة"),
    req("experience", "مدة الخبرة العملية (24 شهرًا)", "bunyan", monthsTrained >= 24 ? "done" : monthsTrained > 0 ? "in_progress" : "missing", `${monthsTrained} من 24 شهرًا`),
    req("coverage", "التأسيس الشامل: كل أنواع القضايا في السنة الأولى", "sba",
      ctx.coverage?.complete ? "done" : ctx.coverage && ctx.coverage.covered > 0 ? "in_progress" : "missing",
      ctx.coverage ? `${ctx.coverage.covered} من ${ctx.coverage.total} أنواع مغطاة عمليًا` : "يبدأ مع أول شهر تدريب"),
    req("reports", "التقارير الشهرية المعتمدة", "bunyan", owed.length && approved >= owed.length ? "done" : approved > 0 ? "in_progress" : "missing",
      owed.length ? `${Math.min(approved, owed.length)} من ${owed.length} تقريرًا` : "تبدأ مع أول شهر تدريب"),
    req("theoretical", "الحد الأدنى من التدريب النظري", t.theoretical.track === "jtc" ? "jtc" : "sba",
      t.theoretical.progressPct >= 100 ? "done" : t.theoretical.progressPct > 0 ? "in_progress" : "missing",
      t.theoretical.track === "none" ? "اختر الاعتماد المهني أو برنامج تطوير المحامين" : `${t.theoretical.progressPct}% مكتمل`),
    req("criminal_record", "شهادة خلو السوابق", "moj", ctx.criminalRecordDone ? "done" : "missing", ctx.criminalRecordDone ? "صادرة من وزارة العدل" : "تُطلب من وزارة العدل قبل التقديم"),
  ];
}

// ── Office facts shown to trainees ──────────────────────────────────────────
/** Share of an office's monthly reports sent by the due day: a verified fact, never a review. */
export function onTimeShare(officeId: string, trainees: Trainee[], reports: MonthlyReport[]) {
  const ids = new Set(trainees.filter((t) => t.officeId === officeId).map((t) => t.id));
  const sent = reports.filter((r) => ids.has(r.traineeId) && r.submittedAt);
  if (!sent.length) return null;
  const onTime = sent.filter((r) => r.submittedAt!.slice(0, 7) === addMonths(r.month, 1) && Number(r.submittedAt!.slice(8, 10)) <= REPORT_DUE_DAY).length;
  return Math.round((onTime / sent.length) * 100);
}


// ── Task deadlines (added 7 Dec) ────────────────────────────────────────────
export const DUE_SOON_HOURS = 48;         // a task due within 48 hours is flagged «قريب»
/** Deadline as an absolute time. Times are Riyadh (UTC+3). */
export const taskDeadline = (t: Pick<Task, "due" | "dueTime">) => new Date(`${t.due}T${t.dueTime ?? "23:59"}:00+03:00`);
export type DeadlineState = "overdue" | "soon" | "later" | "closed";
export function deadline(t: Pick<Task, "due" | "dueTime" | "status">, now: Date): { state: DeadlineState; ms: number; label: string } {
  const ms = taskDeadline(t).getTime() - now.getTime();
  if (t.status === "done" || t.status === "approved") return { state: "closed", ms, label: t.status === "approved" ? "معتمدة" : "سُلّمت" };
  const abs = Math.abs(ms);
  const days = Math.floor(abs / 864e5);
  const hours = Math.floor((abs % 864e5) / 36e5);
  const span = days ? `${days} ${days === 1 ? "يوم" : days === 2 ? "يومان" : days <= 10 ? "أيام" : "يومًا"}${hours ? ` و${hours} س` : ""}` : `${Math.max(1, hours)} س`;
  if (ms < 0) return { state: "overdue", ms, label: `متأخرة ${span}` };
  return { state: ms <= DUE_SOON_HOURS * 36e5 ? "soon" : "later", ms, label: `متبقٍ ${span}` };
}
/** «الإثنين 8 ديسمبر · 09:00» */
const AR_DAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
export const dayName = (iso: string) => AR_DAYS[new Date(`${iso.slice(0, 10)}T12:00:00Z`).getUTCDay()];

// ── Licence workflow (added 7 Dec) ──────────────────────────────────────────
export const LICENCE_FEE = 500;           // SAR, five-year licence, paid through SADAD after the ministry's approval (to confirm with the authority)
export const LICENCE_YEARS = 5;
export const LICENCE_STEPS: { key: LicenceStep; title: string; who: string }[] = [
  { key: "ready", title: "اكتمال المتطلبات", who: "مِراس" },
  { key: "supervisor", title: "إقرار المشرف بإتمام التدريب", who: "المكتب" },
  { key: "authority", title: "شهادة إتمام التدريب", who: "الهيئة" },
  { key: "moj_review", title: "طلب الترخيص في ناجز", who: "وزارة العدل" },
  { key: "payment", title: "سداد رسوم الرخصة", who: "سداد" },
  { key: "issued", title: "إصدار الرخصة", who: "وزارة العدل" },
];
export const licenceStepIndex = (k: LicenceStep) => LICENCE_STEPS.findIndex((s) => s.key === k);

// ── Readiness and the trainee record (added 7 Dec) ──────────────────────────
export const EXPERIENCE_LABEL: Record<ExperienceEntry["kind"], string> = {
  internship: "تدريب صيفي", volunteer: "تطوع", moot: "محكمة صورية", research: "بحث", work: "عمل",
};
/** What makes a registry profile useful to an office. Each item is a fact the trainee controls. */
export function profileChecks(t: Trainee) {
  return [
    { key: "headline", label: "نبذة قصيرة", done: !!t.headline?.trim() },
    { key: "interests", label: "مجال واحد على الأقل", done: t.interests.length > 0 },
    { key: "skills", label: "ثلاث مهارات", done: t.skills.length >= 3 },
    { key: "experience", label: "خبرة أو نشاط واحد", done: (t.experience?.length ?? 0) > 0 },
    { key: "track", label: "مسار التدريب النظري", done: t.theoretical.track !== "none" },
  ];
}

/** How well a seat fits a graduate: a sort hint shown with its reasons, never a filter or a score the office sees. */
export function seatFit(seat: Seat, t: Trainee) {
  const reasons: string[] = [];
  const areas = seat.practiceAreas.filter((a) => t.interests.includes(a));
  if (seat.city === t.city) reasons.push("في مدينتك");
  if (areas.length) reasons.push(`${areas.map((a) => AREA_LABEL[a]).join(" و")} من اهتماماتك`);
  const skills = (seat.preferredSkills ?? []).filter((k) => t.skills.includes(k));
  if (skills.length) reasons.push(`مهارة مطلوبة لديك: ${skills.join("، ")}`);
  if (seat.hoursPerWeek >= MIN_HOURS_WEEK) reasons.push(`${seat.hoursPerWeek} ساعة أسبوعيًا`);
  const level = (seat.city === t.city ? 1 : 0) + (areas.length ? 1 : 0) + (skills.length ? 1 : 0);
  return { level: level as 0 | 1 | 2 | 3, reasons };
}

// ── Capacity map (added 7 Dec) ──────────────────────────────────────────────
/** Free supervisor places: each supervisor's cap minus the trainees they supervise now. */
export const freeSlots = (sups: Supervisor[], trainees: Trainee[]) =>
  sups.reduce((a, s) => a + Math.max(0, s.traineeCap - trainees.filter((t) => t.supervisorId === s.id && t.stage !== "graduate" && t.stage !== "licensed").length), 0);

// ---- Circulars, requests and the hearings calendar ----
export const REQUEST_SLA_DAYS = 5;          // working answer due within 5 days of a request (proposed service level)

export const REQUEST_CATEGORY_LABEL: Record<RequestCategory, string> = {
  plan: "الخطة التدريبية", report: "التقرير الشهري", placement: "التدريب التكميلي", licence: "الرخصة", account: "الحساب والبيانات", other: "أخرى",
};
export const REQUEST_STATUS_LABEL: Record<RequestStatus, string> = {
  open: "جديد", in_review: "قيد المعالجة", needs_info: "بانتظار ردّك", closed: "مغلق",
};
export const AUDIENCE_LABEL: Record<CircularAudience, string> = { trainee: "المتدربون", office: "المكاتب", all: "المتدربون والمكاتب" };

/** Response due date for a request opened at `at` (ISO), counting calendar days. */
export function requestDueBy(at: string): string {
  const d = new Date(at);
  d.setUTCDate(d.getUTCDate() + REQUEST_SLA_DAYS);
  return d.toISOString().slice(0, 10);
}

/** Days left until a YYYY-MM-DD date, negative when past. */
export function daysUntil(day: string, now: Date): number {
  const a = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const [y, m, d] = day.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - a) / 86_400_000);
}

/** Circulars an account should see, newest first. */
export function circularsFor<T extends { audience: CircularAudience; publishedAt: string }>(all: T[], role: Role): T[] {
  return all.filter((c) => role === "authority" || c.audience === "all" || c.audience === role).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export interface CalendarEvent { uid: string; title: string; date: string; time?: string; place?: string }
/** iCalendar text (RFC 5545) for the trainee's calendar app. Times are Riyadh local (UTC+3). */
export function toIcs(events: CalendarEvent[], stamp: Date): string {
  const esc = (s: string) => s.replace(/[\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
  const dt = (date: string, time?: string) => {
    if (!time) return `;VALUE=DATE:${date.replace(/-/g, "")}`;
    const [h, m] = time.split(":").map(Number);
    const u = new Date(Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)), h - 3, m));
    return `:${u.toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`;
  };
  const st = stamp.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Miras//AR", "CALSCALE:GREGORIAN"];
  for (const e of events) {
    lines.push("BEGIN:VEVENT", `UID:${e.uid}@miras`, `DTSTAMP:${st}`, `DTSTART${dt(e.date, e.time)}`, `SUMMARY:${esc(e.title)}`);
    if (e.place) lines.push(`LOCATION:${esc(e.place)}`);
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

/* ---------- Progress evidence (attachments pass, 7 Dec) ---------- */

export interface EvidenceUnit {
  kind: "task" | "session" | "study";
  title: string;
  date: string;
  detail?: string;
  ref?: string;
}

/** What counted toward one plan item, oldest first: approved or handed-in tasks, confirmed sessions, study hours. */
export function planItemEvidence(item: PlanItem, tasks: Task[], reports: MonthlyReport[]): EvidenceUnit[] {
  const fromTasks: EvidenceUnit[] = tasks
    .filter((t) => t.planItemId === item.id && (t.status === "done" || t.status === "approved"))
    .map((t) => ({ kind: "task", title: t.title, date: (t.submittedAt ?? t.due).slice(0, 10), detail: t.status === "approved" ? "معتمدة" : "مسلّمة", ref: t.id }));
  const fromSessions: EvidenceUnit[] = reports.flatMap((r) => r.sessions)
    .filter((s) => s.planItemId === item.id && s.check === "confirmed")
    .map((s) => ({ kind: "session", title: `جلسة في ${s.court}`, date: s.date.slice(0, 10), detail: "حضور مؤكَّد", ref: s.najizRef }));
  const fromStudy: EvidenceUnit[] = item.unit === "ساعة"
    ? reports.flatMap((r) => r.study).filter((s) => s.planItemId === item.id)
        .flatMap((s) => Array.from({ length: s.hours }, () => ({ kind: "study" as const, title: s.note || "ساعة دراسة", date: "", detail: "ساعة دراسة" })))
    : [];
  return [...fromTasks, ...fromSessions, ...fromStudy]
    .sort((a, b) => (a.date || "9").localeCompare(b.date || "9"))
    .slice(0, item.requiredCount);
}
