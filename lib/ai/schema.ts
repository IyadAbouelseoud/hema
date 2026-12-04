import { z } from "zod";

// /api/extract contract (blueprint §10). Same shape for Anthropic, Gemini and the offline fallback.
export const ExtractSchema = z.object({
  docType: z.enum(["bank_statement", "bank_receipt", "message", "other"]),
  amount: z.number().nullable(),
  currency: z.string().nullable(),
  date: z.string().nullable(),
  direction: z.enum(["in", "out", "unknown"]),
  counterpartyLabel: z.string().nullable(),
  mentionsReturnRequest: z.boolean(),
  confidence: z.enum(["low", "medium", "high"]),
});
export type ExtractSuggestion = z.infer<typeof ExtractSchema>;

export const ExtractRequest = z.object({ filename: z.string(), mime: z.enum(["image/png", "image/jpeg"]), base64: z.string() });
export interface ExtractResponse { suggestion: ExtractSuggestion; mode: "anthropic" | "gemini" | "fallback"; }
