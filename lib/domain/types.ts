// Bunyan data contract (v3, 6 Dec 2026). Additive changes only after the foundation PR (see AGENTS.md §4).
// All dates are ISO strings. All money is SAR. Months are "YYYY-MM".

export type Role = "trainee" | "office" | "authority" | "inspector";

export interface Account {
  id: string;
  role: Role;
  name: string;              // person's display name
  title: string;             // e.g. «محامٍ متدرب», «مشرف تدريب», «مختص متابعة»
  orgName?: string;          // office or department
  refId: string;             // traineeId / supervisorId / staff id
}

/** Where a fact comes from. Shown on screen as «المصدر: …». */
export type SourceKey =
  | "najiz" | "moj" | "sba" | "jtc" | "qiwa" | "gosi" | "mudad" | "muwathiq" | "mueen" | "bunyan";

export type PracticeArea =
  | "commercial" | "labor" | "family" | "criminal" | "administrative" | "real_estate" | "enforcement" | "general";

export type TraineeStage = "graduate" | "training" | "licensing" | "licensed";

export interface Trainee {
  id: string;
  name: string;
  nationalIdMasked: string;  // e.g. "1•••••••42"
  city: string;
  degree: string;            // «بكالوريوس القانون — جامعة الملك عبدالعزيز»
  graduationYear: number;
  gpa?: string;              // shown as written, e.g. "4.21 / 5"
  skills: string[];
  interests: PracticeArea[];
  courses: { title: string; provider: SourceKey; hours: number; done: boolean }[];
  availability: "now" | "within_month" | "training";
  registryVisible: boolean;
  stage: TraineeStage;
  theoretical: { track: "sba" | "jtc" | "none"; progressPct: number };
  officeId?: string;
  supervisorId?: string;
  planId?: string;
  startDate?: string;
  najizRegisteredAt?: string;
}

export interface Supervisor {
  id: string;
  officeId: string;
  name: string;
  yearsPractice: number;
  traineeCap: number;        // Exec. Reg. Art. 30 cap (value set by the authority)
}

export interface Office {
  id: string;
  name: string;
  city: string;
  practiceAreas: PracticeArea[];
  licenceNo: string;
  badge?: "accredited";
  lastInspection?: { date: string; outcome: InspectionOutcome };
}

export interface Seat {
  id: string;
  officeId: string;
  supervisorId: string;
  city: string;
  practiceAreas: PracticeArea[];
  hoursPerWeek: number;
  stipend: number;           // monthly, SAR; 0 allowed but shown plainly
  planId: string;
  openings: number;
  publishedAt: string;
  closesAt: string;
  requirements: string[];
}

export type PlanCategory = "sessions" | "pleading" | "drafting" | "study" | "ethics";

export interface PlanItem {
  id: string;
  title: string;
  category: PlanCategory;
  requiredCount: number;
  unit: string;              // «جلسة», «لائحة», «ساعة»
  caseType?: PracticeArea;
}

export interface Plan {
  id: string;
  title: string;
  basis: string;             // «متطلبات وزارة العدل للتدريب العملي والنظري»
  approvedBy?: string;       // authority staff name
  approvedAt?: string;
  items: PlanItem[];
}

export type TaskStatus = "assigned" | "done" | "approved";

export interface Task {
  id: string;
  traineeId: string;
  planItemId: string;        // required: a task outside the plan does not count
  title: string;
  due: string;
  status: TaskStatus;
  month: string;
}

export type SessionRole = "listener" | "assisting" | "pleading";
export type SessionCheck = "confirmed" | "review" | "unavailable";

export interface SessionClaim {
  id: string;
  najizRef: string;
  date: string;
  court: string;
  role: SessionRole;
  planItemId: string;
  check?: SessionCheck;
  checkNote?: string;
  clarification?: string;
}

export type ReportStatus = "draft" | "submitted" | "approved" | "returned";

export interface StudyEntry {
  moduleId: string;
  planItemId: string;
  hours: number;
  note: string;
}

export interface MonthlyReport {
  id: string;
  traineeId: string;
  month: string;
  taskIds: string[];
  sessions: SessionClaim[];
  gaps: PracticeArea[];      // case types the office did not cover this month
  study: StudyEntry[];
  summary: string;
  status: ReportStatus;
  submittedAt?: string;
  reviewedAt?: string;
  reviewNote?: string;
}

/** A trainee's reason for a late or missing report. Pauses the escalation ladder, never erases history. */
export interface Justification {
  id: string;
  traineeId: string;
  month: string;
  text: string;
  at: string;
}

export interface Contact {
  traineeId: string;
  at: string;
  channel: "message" | "call" | "visit";
}

export interface LearningModule {
  id: string;
  title: string;
  provider: SourceKey;
  hours: number;
  caseType: PracticeArea;
  countsToward: PlanCategory;
}

export type ConfidentialCategory = "unrelated_tasks" | "hours" | "pay" | "supervision" | "conduct" | "other";
export type ConfidentialStatus = "received" | "needs_info" | "in_review" | "inspection" | "closed";

/** Never selectable from the office or supervisor side (see lib/store.ts selectors + tests). */
export interface ConfidentialReport {
  id: string;
  traineeId: string;
  officeId: string;
  category: ConfidentialCategory;
  text: string;
  createdAt: string;
  status: ConfidentialStatus;
  ai?: { summary: string; missing: string[]; mode: "gemini" | "rules" };
  assignee?: string;
  history: { at: string; by: string; action: string }[];
}

export type InspectionOutcome = "compliant" | "notes" | "follow_up";
export type InspectionStatus = "scheduled" | "done";

export interface ChecklistItem {
  id: string;
  question: string;
  answer?: "yes" | "no" | "na";
  note?: string;
}

export interface Inspection {
  id: string;
  officeId: string;
  inspectorId: string;
  reason: string;
  riskAtAssign: number;
  date: string;
  status: InspectionStatus;
  checklist: ChecklistItem[];
  outcome?: InspectionOutcome;
  findings?: string;
}

export type MatchStatus = "open" | "ranking" | "matched";

export interface MatchRound {
  id: string;
  title: string;
  opensAt: string;
  closesAt: string;
  status: MatchStatus;
  traineeRanks: Record<string, string[]>;   // traineeId → seatIds (most wanted first); confidential
  seatRanks: Record<string, string[]>;      // seatId → traineeIds (most wanted first)
  result?: Record<string, string | null>;   // traineeId → seatId or null
}

export interface Invitation {
  id: string;
  officeId: string;
  traineeId: string;
  seatId?: string;
  at: string;
  status: "sent" | "accepted" | "declined";
}

export type RequirementStatus = "done" | "in_progress" | "missing";

export interface LicenceRequirement {
  key: string;
  title: string;
  source: SourceKey;
  status: RequirementStatus;
  detail: string;
}

export interface AuditEntry {
  seq: number;
  at: string;
  actor: string;
  role: Role;
  action: string;
  refId: string;
  payloadHash: string;
  prevHash: string;
  hash: string;
}

/** Derived, never stored. */
export type EscalationStage = "on_track" | "late" | "justification_requested" | "paused" | "referred";
