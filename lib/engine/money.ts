import type { FactEvent } from "@/lib/types";

/** Salary month an event belongs to: explicit `month`, else yyyy-mm of its date. */
export const monthOf = (e: FactEvent): string => e.month ?? e.date.slice(0, 7);

export const sum = (xs: FactEvent[]): number => xs.reduce((a, e) => a + (e.amount ?? 0), 0);

export const daysBetween = (fromIso: string, toIso: string): number =>
  Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 86_400_000);

/** A message proves a request, not a payment → only "documented" counts as a documented return. */
export const isDocumented = (e: FactEvent): boolean => e.source.evidence === "documented";
