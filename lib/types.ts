// FROZEN CONTRACT — build-blueprint.md §4 + blueprint-v2.md §3. Additive changes only, via a CONTRACT-CHANGE entry approved by M6 (AGENTS.md §4).
export type EvidenceLevel = "documented" | "message" | "statement" | "circumstantial"; // circumstantial = «مدعوم بقرينة» (statement + matching ATM withdrawal) — added for S8, approved by M6 4 Dec
export type SourceType = "bank_statement" | "bank_receipt" | "message_screenshot" | "contract" | "gosi_certificate" | "trainee_statement" | "task_log"
  | "attendance_log" | "supervisor_signoff" | "payday_declaration" | "course_receipt"; // v2 (CONTRACT-CHANGE 2026-12-05)

export interface Attachment { id: string; name: string; mime: string; sha256: string; dataUrl?: string; }

export interface Source { type: SourceType; evidence: EvidenceLevel; attachmentIds: string[]; note?: string; }

export type EventKind =
  | "salary_deposit"        // employer → trainee
  | "return_request"        // asked to give money back (no money moved)
  | "return_executed"       // money actually given back (transfer or cash)
  | "outgoing_transfer"     // trainee → someone, purpose unknown
  | "task"                  // a task performed
  | "hours"                 // hours worked in a week
  | "atm_withdrawal"        // cash withdrawn by trainee (S8 corroboration for cash returns)
  // ---- v2 (CONTRACT-CHANGE 2026-12-05, approved by M6) ----
  | "attendance"            // one working day: check-in/out + geofence yes/no (no coordinates stored)
  | "daily_report"          // end-of-day progress report linked to a plan item, signed off by the supervisor
  | "payday_confirmation"   // «إقرار استلام الراتب»: received / late / partial / not_received
  | "course_fee";           // fee paid by the trainee for mandatory courses (100-hour track)

export interface FactEvent {
  id: string; kind: EventKind; date: string;          // ISO yyyy-mm-dd
  month?: string;                                     // "2026-11" salary month it relates to
  amount?: number;                                    // SAR
  method?: "transfer" | "cash";
  counterparty?: { label: string; identitySource: EvidenceLevel };
  linkedRequestId?: string;                           // return_executed → return_request
  task?: { title: string; inPlan: boolean; planItem?: string };
  hours?: number;                                     // for kind "hours"
  source: Source;
  aiSuggested?: boolean; confirmedByUser: boolean;
  // ---- v2 optional payloads (one per v2 kind) ----
  attendance?: AttendanceRecord;                      // kind "attendance"
  report?: DailyReport;                               // kind "daily_report"
  payday?: PaydayDeclaration;                         // kind "payday_confirmation"
}

export interface CaseFile {
  id: string; traineeAlias: string;                   // e.g. "سارة (افتراضي)"
  registeredWage: number;                             // GOSI
  contractWage: number;
  contractDate: string; registrationDate?: string;
  trainingPlan: string[];
  events: FactEvent[]; attachments: Attachment[];
  createdAt: string;
  // ---- v2 optional (CONTRACT-CHANGE 2026-12-05) ----
  officeId?: string;                                  // → Office.id (fictional)
  supervisorAlias?: string;
  track?: TrainingTrack;
  expectedPayday?: number;                            // day of month 1–28 the wage is due (for PAY_LATE)
  payAgreement?: "written" | "oral" | "unclear" | "none";
  fundedBy?: "office" | "tamheer" | "hrdf_support";   // who pays the stipend
  city?: string; practiceAreas?: string[];            // used to match relocation options
}

export type FindingCode =
  | "RETAINED_BELOW_REGISTERED" | "RETURN_OVER_HALF" | "RETURN_WITHOUT_CONSENT_DOC"
  | "REQUEST_NOT_EXECUTED" | "UNKNOWN_TRANSFER" | "STATEMENT_ONLY_RETURN" | "CIRCUMSTANTIAL_RETURN"
  | "SUPERVISION_GAP" | "HOURS_OVER_LIMIT" | "REGISTRATION_DELAY" | "NO_ISSUE"
  // ---- v2 ----
  | "HOURS_BELOW_MIN"       // logged week < minimum hours (protects training integrity; never an accusation)
  | "PAY_LATE" | "PAY_PARTIAL" | "PAY_NOT_RECEIVED"   // from the trainee's payday declaration
  | "REPORTS_UNSIGNED"      // daily reports waiting for supervisor sign-off too long
  | "PLAN_COVERAGE_LOW";    // plan items with no logged work

export interface Figure { label: string; value: number; sources: { eventId: string; evidence: EvidenceLevel }[]; }

export interface MonthLedger {
  month: string; registered: number; deposited: number;
  returnedDocumented: number; returnedStatementOnly: number; requestedNotExecuted: number;
  returnedCircumstantial: number;                     // subset of returnedStatementOnly backed by an ATM withdrawal (S8)
  retainedDocumented: number; retainedPerStatement: number; figures: Figure[];
}

export interface Finding { code: FindingCode; severity: "info" | "warn" | "high"; month?: string; message: string; eventIds: string[]; legalRefIds: string[]; routeIds: string[]; }

export interface Analysis { months: MonthLedger[]; supervisionGapPct: number | null; findings: Finding[]; generatedAt: string; engineVersion: string; }

// ---- Non-frozen helper types (additive only) ----
export type RouteId = "HRSD" | "LABOR_CLAIM" | "MOJ_SBA" | "PP_NAZAHA" | "HRSD_AMICABLE" | "HRDF"; // v2: «التسوية الودية», HRDF for Tamheer-funded trainees
export interface LegalRef { id: string; law: string; article: string; quoteAr: string; url: string; verified: boolean; }
export interface LinkSuggestion { transferId: string; requestId: string; promptAr: string; }

// =====================================================================
// v2 CONTRACT (CONTRACT-CHANGE 2026-12-05, approved by M6 BUNYAN). Additive only.
// Covers: daily loop (attendance, reports, payday), offices + fairness zones,
// complaints + AI triage, inspections, decisions, relocation, support tickets, audit chain.
// =====================================================================

export type TrainingTrack = "office" | "jtc_program";  // office = lawyer's office + 100h courses (or SASL); jtc_program = Judicial Training Center program
export type Role = "trainee" | "supervisor" | "inspector" | "admin";

export interface AttendanceRecord {
  checkIn: string; checkOut?: string;                 // ISO datetime
  geo: "inside" | "outside" | "unavailable" | "manual"; // result of an on-device geofence check — raw coordinates are NEVER stored
  minutes?: number;                                   // derived from checkIn/checkOut
}

export interface Signoff { status: "pending" | "approved" | "returned"; by?: string; at?: string; commentAr?: string; }

export interface DailyReport {
  planItem?: string; inPlan: boolean;                 // must match CaseFile.trainingPlan when inPlan
  summaryAr: string; hours?: number;
  signoff: Signoff;
}

export type PayStatus = "received" | "late" | "partial" | "not_received";
export interface PaydayDeclaration {
  month: string;                                      // "2026-11"
  status: PayStatus;
  expectedAmount?: number; receivedAmount?: number;
  daysLate?: number;
}

// ---- Offices & fairness zones ----
export type Zone = "green" | "yellow" | "red";
export type OfficeStatus = "active" | "under_review" | "improvement_plan" | "training_suspended" | "removed";

export interface Office {
  id: string; nameAr: string;                         // always fictional, ends with «(افتراضي)»
  city: string; practiceAreas: string[];
  licenceRef: string;                                 // fictional licence number
  capacity: number; currentTrainees: number;
  status: OfficeStatus;
}

/** Aggregated, anonymised facts about one office. Built from confirmed data only. */
export interface OfficeSignals {
  officeId: string;
  traineeCount: number; monthsObserved: number;
  pay: Record<PayStatus, number>;                     // count of payday declarations by status
  documentedReturnMonths: number;                     // months with RETAINED_BELOW_REGISTERED (high)
  supervisionGapPct: number | null;
  signedReportPct: number | null;                     // approved / all daily reports
  hoursOverLimitWeeks: number; hoursBelowMinWeeks: number;
  complaintsSubstantiated: number; complaintsOpen: number;
  inspection?: "satisfactory" | "needs_improvement" | "serious";
}

export interface ScoreComponent { key: string; labelAr: string; weight: number; value: number; noteAr: string; }

export interface OfficeScore {
  officeId: string;
  score: number;                                      // 0–100
  zone: Zone;                                         // RECOMMENDED zone. Status changes only through an OfficeDecision by a human.
  provisional: boolean;                               // too little data → shown as «مؤقت»
  reasonsAr: string[];
  components: ScoreComponent[];
  computedAt: string; engineVersion: string;
}

// ---- Complaints & AI triage ----
export type ComplaintCategory = "wage_return" | "wage_unpaid_late" | "hours" | "supervision" | "registration" | "conduct" | "other";
export type ComplaintStatus =
  | "draft" | "needs_info" | "screened" | "in_review" | "second_review"
  | "office_reply" | "inspection" | "decided" | "closed";

export interface TriageResult {
  completeness: number;                               // 0–100
  missingAr: string[];                                // what the trainee should add — shown to the trainee, kindly
  suggestedCategory: ComplaintCategory;
  evidence: Record<EvidenceLevel, number>;            // count of linked events by evidence level
  priority: "low" | "normal" | "high" | "urgent";
  summaryAr: string;
  recommendation: "forward" | "ask_for_info";         // AI NEVER rejects. Rejection needs two humans (ReviewNote).
  mode: "gemini" | "rules";
}

export interface ReviewNote {
  by: string; role: Role; at: string;
  action: "forward" | "request_info" | "propose_reject" | "confirm_reject" | "escalate_inspection" | "close";
  noteAr: string;
}

export interface Complaint {
  id: string; caseId?: string; officeId: string;
  traineeAlias: string; anonymousToOffice: boolean;
  category: ComplaintCategory; narrativeAr: string;
  eventIds: string[];                                 // facts from the trainee's file the complaint relies on
  createdAt: string; status: ComplaintStatus;
  triage?: TriageResult; reviews: ReviewNote[];
  slaDueAt?: string;
}

// ---- Inspection, decision, relocation ----
export type DecisionOutcome = "keep" | "improvement_plan" | "suspend_training" | "remove_and_refer";

export interface Inspection {
  id: string; officeId: string; complaintIds: string[];
  inspectorAlias: string; scheduledFor: string; visitedAt?: string;
  checklist: { itemAr: string; ok: boolean | null; noteAr?: string }[];
  attachments: Attachment[];                          // hashed like trainee attachments
  outcome?: OfficeSignals["inspection"];
  recommendation?: DecisionOutcome; reportAr?: string;
}

export interface OfficeDecision {
  id: string; officeId: string; outcome: DecisionOutcome;
  decidedBy: string; decidedAt: string; rationaleAr: string;
  referralRouteIds: RouteId[];                        // printed for the authority; nothing is sent automatically
  officeReplyAr?: string;                             // «حق الرد» — shown next to the decision
  appealDeadline?: string;
}

export interface RelocationOption {
  officeId: string; score: number; zone: Zone;
  seatsLeft: number; matchReasonsAr: string[];
}

export interface HoursStatement {                     // carried to the new office (teach-out)
  caseId: string; fromOfficeId: string;
  loggedHours: number; signedHours: number;
  planItemsCovered: string[];
  generatedAt: string; fingerprint?: string;
}

// ---- Support desk ----
export type TicketStatus = "open" | "pending_user" | "escalated" | "resolved";
export interface TicketMessage { by: string; role: Role | "assistant"; at: string; textAr: string; aiDraft?: boolean; }
export interface SupportTicket {
  id: string; fromAlias: string; role: Role;
  subjectAr: string; messages: TicketMessage[];
  status: TicketStatus; priority: "low" | "normal" | "high" | "urgent";
  slaDueAt: string; linkedComplaintId?: string;
}

// ---- Tamper-evident audit chain ----
export interface AuditEntry {
  seq: number; at: string; actor: string; role: Role;
  action: string; refId: string;
  payloadHash: string;                                // sha256 of the canonical payload
  prevHash: string;                                   // hash of the previous entry ("0"*64 for the first)
  hash: string;                                       // sha256(canonical({seq,at,actor,role,action,refId,payloadHash,prevHash}))
}

export interface RightsTip { id: string; textAr: string; legalRefId?: string; actionAr?: string; href?: string; }
