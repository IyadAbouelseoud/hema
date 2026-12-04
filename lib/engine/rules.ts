// Thresholds are defaults; M5 confirms with the lawyer (blueprint §5, §15; blueprint-v2 §6). Change here only.
export const RULES = {
  RETURN_OVER_HALF_RATIO: 0.5,          // LL-93
  SUPERVISION_GAP_PCT: 40,              // REG-34 / REG-32
  SUPERVISION_MIN_TASKS: 5,
  WEEKLY_HOURS_LIMIT: 48,               // LL-98
  REGISTRATION_DEADLINE_DAYS: 5,        // REG-31
  LINK_WINDOW_DAYS: 7,                  // transfer 0–7 days after payday
  LINK_AMOUNT_TOLERANCE: 0.1,           // ±10% of open request
  LINK_SHARE_OF_DEPOSIT: 0.4,           // or ≥ 40% of deposit
  ATM_WINDOW_DAYS: 3,                   // ATM withdrawal 0–3 days after request or payday (S8)
  ATM_AMOUNT_TOLERANCE: 0.1,

  // ---- v2 (approved by M6 2026-12-05; M5 to confirm sources/wording) ----
  WEEKLY_HOURS_MIN: 30,                 // REG-32 + MoJ decision Sept 2025 (6 h/day or 30 h/week) — M5 verify decision no.
  SIGNOFF_PENDING_DAYS: 3,              // daily report unsigned longer than this → REPORTS_UNSIGNED
  PLAN_COVERAGE_MIN_REPORTS: 10,        // need ≥10 in-plan logs before judging coverage
  PLAN_COVERAGE_MIN_PCT: 50,            // < 50% of plan items touched → PLAN_COVERAGE_LOW

  // Office fairness score (0–100) → recommended zone. A zone NEVER changes office status by itself.
  ZONE_GREEN_MIN: 75,
  ZONE_YELLOW_MIN: 50,                  // below → red is only RECOMMENDED, and only with an inspection or substantiated complaint
  SCORE_MIN_TRAINEES: 2,                // fewer → provisional (small offices: protects complainant anonymity)
  SCORE_MIN_MONTHS: 2,
  SCORE_WEIGHTS: { pay: 30, retention: 25, supervision: 20, hours: 15, complaints: 10 },

  // Complaints & SLA (modelled on CFPB 15/60-day and FHRS 21-day appeal; M5/M6 to confirm)
  TRIAGE_FORWARD_MIN: 60,               // completeness ≥ 60 → forward to a human; below → ask the trainee for info (never reject)
  FIRST_REVIEW_SLA_DAYS: 5,
  OFFICE_REPLY_DAYS: 15,                // «حق الرد»
  APPEAL_DAYS: 21,
} as const;

export const ENGINE_VERSION = "0.2.0";
