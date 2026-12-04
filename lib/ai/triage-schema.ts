import { z } from "zod";

// /api/triage contract (blueprint-v2 §7). The AI only rewrites the SUMMARY and the "what is missing" hints
// in kind, plain Arabic. Completeness, evidence counts, priority and recommendation come from lib/engine/triage.ts.
export const TriageAiSchema = z.object({
  summaryAr: z.string().max(400),
  missingAr: z.array(z.string().max(160)).max(4),
  toneFlag: z.enum(["calm", "distressed", "angry"]),   // helps humans respond with care; never used to deprioritise
});
export type TriageAi = z.infer<typeof TriageAiSchema>;

export const TriageRequest = z.object({
  complaint: z.object({ id: z.string(), category: z.string(), narrativeAr: z.string().max(4000) }),
  rules: z.object({ completeness: z.number(), missingAr: z.array(z.string()), summaryAr: z.string() }),
});
