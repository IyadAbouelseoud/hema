// FROZEN CONTRACT — build-blueprint.md §4. Do not change without the M6 + M3 + M1 sign-off (see AGENTS.md §4).
export type EvidenceLevel = "documented" | "message" | "statement" | "circumstantial"; // circumstantial = «مدعوم بقرينة» (statement + matching ATM withdrawal) — added for S8, approved by M6 4 Dec
export type SourceType = "bank_statement" | "bank_receipt" | "message_screenshot" | "contract" | "gosi_certificate" | "trainee_statement" | "task_log";

export interface Attachment { id: string; name: string; mime: string; sha256: string; dataUrl?: string; }

export interface Source { type: SourceType; evidence: EvidenceLevel; attachmentIds: string[]; note?: string; }

export type EventKind =
  | "salary_deposit"        // employer → trainee
  | "return_request"        // asked to give money back (no money moved)
  | "return_executed"       // money actually given back (transfer or cash)
  | "outgoing_transfer"     // trainee → someone, purpose unknown
  | "task"                  // a task performed
  | "hours"                 // hours worked in a week
  | "atm_withdrawal";       // cash withdrawn by trainee (S8 corroboration for cash returns)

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
}

export interface CaseFile {
  id: string; traineeAlias: string;                   // e.g. "سارة (افتراضي)"
  registeredWage: number;                             // GOSI
  contractWage: number;
  contractDate: string; registrationDate?: string;
  trainingPlan: string[];
  events: FactEvent[]; attachments: Attachment[];
  createdAt: string;
}

export type FindingCode =
  | "RETAINED_BELOW_REGISTERED" | "RETURN_OVER_HALF" | "RETURN_WITHOUT_CONSENT_DOC"
  | "REQUEST_NOT_EXECUTED" | "UNKNOWN_TRANSFER" | "STATEMENT_ONLY_RETURN" | "CIRCUMSTANTIAL_RETURN"
  | "SUPERVISION_GAP" | "HOURS_OVER_LIMIT" | "REGISTRATION_DELAY" | "NO_ISSUE";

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
export type RouteId = "HRSD" | "LABOR_CLAIM" | "MOJ_SBA" | "PP_NAZAHA";
export interface LegalRef { id: string; law: string; article: string; quoteAr: string; url: string; verified: boolean; }
export interface LinkSuggestion { transferId: string; requestId: string; promptAr: string; }
