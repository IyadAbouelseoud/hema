import type { ExtractSuggestion } from "./schema";

// Canned answers for the 3 fictional demo docs in public/demo-docs/. Keys = filename.
export const FALLBACK: Record<string, ExtractSuggestion> = {
  "receipt-nov.png":   { docType: "bank_receipt", amount: 3000, currency: "SAR", date: "2026-11-28", direction: "out", counterpartyLabel: "خ. م.", mentionsReturnRequest: false, confidence: "high" },
  "message-nov.png":   { docType: "message", amount: 3000, currency: "SAR", date: "2026-11-27", direction: "unknown", counterpartyLabel: "مدير المكتب", mentionsReturnRequest: true, confidence: "medium" },
  "statement-nov.png": { docType: "bank_statement", amount: 4000, currency: "SAR", date: "2026-11-27", direction: "in", counterpartyLabel: "مكتب المحاماة (افتراضي)", mentionsReturnRequest: false, confidence: "high" },
};

export const UNKNOWN: ExtractSuggestion = { docType: "other", amount: null, currency: null, date: null, direction: "unknown", counterpartyLabel: null, mentionsReturnRequest: false, confidence: "low" };
