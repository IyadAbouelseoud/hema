// Thresholds are defaults; M5 confirms with the lawyer (blueprint §5, §15). Change here only.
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
} as const;

export const ENGINE_VERSION = "0.1.0";
