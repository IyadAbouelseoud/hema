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
  theoretical: { track: "sba" | "jtc" | "none"; progressPct: number; doneModules?: string[] };
  officeId?: string;
  supervisorId?: string;
  planId?: string;
  startDate?: string;
  najizRegisteredAt?: string;
  /** Year-two specialization chosen by the trainee (added 6 Dec, two-year curriculum). */
  specialization?: PracticeArea;
  /** Career record entries the trainee keeps (internships, volunteering, moot court, research). Added 7 Dec. */
  experience?: ExperienceEntry[];
  languages?: string[];
  /** Short line the trainee writes for offices. */
  headline?: string;
}

export interface ExperienceEntry {
  id: string;
  kind: "internship" | "volunteer" | "moot" | "research" | "work";
  title: string;
  org: string;
  from: string;              // "YYYY-MM"
  to?: string;               // "YYYY-MM"; absent = ongoing
  note?: string;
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
  /** Opted in to host year-one trainees from other offices (التدريب التكميلي). Added 6 Dec. */
  hosting?: { capacity: number };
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
  /** Added 7 Dec: the seat editor. */
  title?: string;
  description?: string;
  preferredSkills?: string[];
  /** Terms lock once the match result is published. Draft seats are not shown to graduates. */
  state?: "draft" | "published";
  updatedAt?: string;
  /** Each change to published terms is kept and shown to applicants. */
  revisions?: { at: string; change: string }[];
}

export type PlanCategory = "sessions" | "pleading" | "drafting" | "study" | "ethics";

export interface PlanItem {
  id: string;
  title: string;
  category: PlanCategory;
  requiredCount: number;
  unit: string;              // «جلسة», «لائحة», «ساعة»
  caseType?: PracticeArea;
  /** 1 = foundation year (every case type, practically), 2 = specialization year. Absent = both years. */
  year?: 1 | 2;
  /** Year-two items that apply to the trainee's chosen specialization rather than a fixed case type. */
  specialization?: boolean;
}

export interface Plan {
  id: string;
  title: string;
  basis: string;             // «متطلبات وزارة العدل للتدريب العملي والنظري»
  approvedBy?: string;       // authority staff name
  approvedAt?: string;
  items: PlanItem[];
}

/**
 * Supplementary placement (تدريب تكميلي): when the trainee's office does not practise a year-one case type,
 * the trainee attends that case type at a host office that opted in, under a tripartite agreement
 * (home office stays the employer and pays; host supervisor signs off sessions; trainee consents;
 * conflict check and confidentiality undertaking). The authority approves; it does not compel a host.
 * When no host exists in the city, the authority's legal-aid clinic hosts (hostOfficeId = CLINIC_ID). (6 Dec)
 */
export interface Placement {
  id: string;
  traineeId: string;
  hostOfficeId: string;
  caseType: PracticeArea;
  planItemId: string;
  from: string;
  to: string;
  status: "proposed" | "scheduled" | "active" | "done";
  assignedBy: string;
  /** Tripartite agreement (added 6 Dec, upgrade): each party's consent and the host's conflict check. */
  agreement?: { home: boolean; host: boolean; trainee: boolean; conflictCleared: boolean };
  hostSupervisor?: string;
}

/** «in_progress» added 7 Dec. done = submitted by the trainee, approved = confirmed by the supervisor. */
export type TaskStatus = "assigned" | "in_progress" | "done" | "approved";

export interface Task {
  id: string;
  traineeId: string;
  planItemId: string;        // required: a task outside the plan does not count
  title: string;
  due: string;
  status: TaskStatus;
  month: string;
  /** Added 7 Dec: deadline time ("HH:MM", Riyadh) set by the supervisor with the due date. */
  dueTime?: string;
  priority?: "normal" | "high";
  /** Supervisor's brief for the task. */
  brief?: string;
  assignedAt?: string;
  startedAt?: string;
  submittedAt?: string;
  /** What the trainee handed in. */
  submission?: { note: string; file?: string };
  /** Supervisor's note when sending a task back. */
  feedback?: string;
  /** Linked Najiz hearing, when the task is attending or pleading a session. */
  najizRef?: string;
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
  /** Set when the session was attended during a supplementary placement at another office. */
  placementId?: string;
  check?: SessionCheck;
  checkNote?: string;
  clarification?: string;
  /** Supervisor attests attendance when Najiz has no record (e.g. listener). The check state never changes. Added 7 Dec. */
  attestedBy?: string;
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
  /** Added 7 Dec. */
  startedAt?: string;
  /** Short notes from private conversations with trainees during the visit. */
  interviews?: { traineeId: string; note: string }[];
  /** Documents the inspector asked the office to upload after the visit. */
  requests?: string[];
  /** Authority staff decision on the visit result (a human decision). */
  decision?: { by: string; at: string; action: "close" | "follow_up_visit" | "notice" };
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

/**
 * Licence application (added 7 Dec). Miras assembles the dossier from connected sources; the supervisor certifies
 * completion; the authority endorses the training certificate; the request goes to the Ministry of Justice via Najiz.
 */
export type LicenceStep = "ready" | "supervisor" | "authority" | "moj_review" | "payment" | "issued";
export interface LicenceApplication {
  id: string;
  traineeId: string;
  step: LicenceStep;
  createdAt: string;
  criminalRecordRef?: string;
  supervisorSignedAt?: string;
  authorityEndorsedAt?: string;
  authorityBy?: string;
  certificateNo?: string;
  najizRequestNo?: string;
  mojDecisionAt?: string;
  sadadBill?: string;
  paidAt?: string;
  licenceNo?: string;
  issuedAt?: string;
  expiresAt?: string;
}

/** A theoretical-track module (readiness track). Added 7 Dec. */
export interface TrackModule {
  id: string;
  track: "sba" | "jtc";
  title: string;
  hours: number;
}

/** Derived, never stored. */
export type EscalationStage = "on_track" | "late" | "justification_requested" | "paused" | "referred";

/** A circular the authority publishes to trainees, offices or both. Recipients confirm they have read it. */
export type CircularAudience = "trainee" | "office" | "all";
export interface Circular {
  id: string;
  no: string;
  title: string;
  body: string;
  audience: CircularAudience;
  publishedAt: string;
  /** Article or decision the circular rests on, quoted as a fact. */
  basis?: string;
  /** What the recipient has to do, if anything, and by when. */
  action?: { text: string; by?: string };
  /** accountId → ISO time the account confirmed reading. */
  readBy: Record<string, string>;
}

/** A request or inquiry a trainee or office sends to the authority. Not a complaint channel about a person. */
export type RequestCategory = "plan" | "report" | "placement" | "licence" | "account" | "other";
export type RequestStatus = "open" | "in_review" | "needs_info" | "closed";
export interface RequestEvent { at: string; by: string; role: Role; text: string; status?: RequestStatus }
export interface SupportRequest {
  id: string;
  no: string;
  accountId: string;
  fromName: string;
  fromRole: Role;
  category: RequestCategory;
  subject: string;
  createdAt: string;
  /** Response due date (YYYY-MM-DD), from REQUEST_SLA_DAYS in rules. */
  dueBy: string;
  status: RequestStatus;
  events: RequestEvent[];
}

/** Office hearing on Najiz with the trainees the supervisor registered to attend. */
export interface OfficeHearing {
  ref: string;
  officeId: string;
  date: string;
  time: string;
  court: string;
  circuit: string;
  caseType: PracticeArea;
  traineeIds: string[];
}
