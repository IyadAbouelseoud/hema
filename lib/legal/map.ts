import type { FindingCode, RouteId } from "@/lib/types";

/** Finding → legal refs + suggested routes (blueprint §5 table). */
export const FINDING_MAP: Record<FindingCode, { legalRefIds: string[]; routeIds: RouteId[] }> = {
  RETAINED_BELOW_REGISTERED:  { legalRefIds: ["REG-29", "LL-92", "LL-94"], routeIds: ["HRSD", "LABOR_CLAIM"] },
  RETURN_OVER_HALF:           { legalRefIds: ["LL-93"], routeIds: ["HRSD", "LABOR_CLAIM"] },
  RETURN_WITHOUT_CONSENT_DOC: { legalRefIds: ["LL-92"], routeIds: ["HRSD"] },
  REQUEST_NOT_EXECUTED:       { legalRefIds: [], routeIds: [] },
  STATEMENT_ONLY_RETURN:      { legalRefIds: [], routeIds: [] },
  CIRCUMSTANTIAL_RETURN:      { legalRefIds: [], routeIds: [] },
  UNKNOWN_TRANSFER:           { legalRefIds: [], routeIds: [] },
  SUPERVISION_GAP:            { legalRefIds: ["REG-34", "REG-32"], routeIds: ["MOJ_SBA"] },
  HOURS_OVER_LIMIT:           { legalRefIds: ["LL-98", "LL-107"], routeIds: ["HRSD"] },
  REGISTRATION_DELAY:         { legalRefIds: ["REG-31"], routeIds: ["MOJ_SBA"] },
  NO_ISSUE:                   { legalRefIds: [], routeIds: [] },
};
