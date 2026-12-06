// AI assist contracts and the offline rules fallback. Pure: no network, no Date.now().
// The assistant only suggests. It never returns a decision, a status or a verdict.
import { z } from "zod";

export const AssistRequest = z.object({
  kind: z.literal("extract"), text: z.string().min(1).max(6000), month: z.string().regex(/^\d{4}-\d{2}$/),
});
export type AssistRequest = z.infer<typeof AssistRequest>;

export const ExtractResult = z.object({
  sessions: z.array(z.object({
    najizRef: z.string(),
    date: z.string(),
    court: z.string(),
    role: z.enum(["listener", "assisting", "pleading"]),
  })).max(12),
});

export type AssistResponse = { kind: "extract"; mode: "gemini" | "rules"; sessions: z.infer<typeof ExtractResult>["sessions"] };

const REF = /\b([A-Z]{2}-\d{3,5}-\d{3,6})\b/gi;
const DATE = /(\d{4})[-/](\d{1,2})[-/](\d{1,2})|(\d{1,2})[-/](\d{1,2})[-/](\d{4})/;
const COURT = /(المحكمة [^،.\n\d]{3,40}?|محكمة [^،.\n\d]{3,40}?)(?=[،.\n]|\s+(?:بتاريخ|في|يوم|بصفة|رقم)|$)/;

/** Rules fallback: find Najiz references and the date, court and role written near each. */
export function extractSessionsByRules(text: string, month: string): z.infer<typeof ExtractResult>["sessions"] {
  const out: z.infer<typeof ExtractResult>["sessions"] = [];
  const seen = new Set<string>();
  for (const m of text.matchAll(REF)) {
    const ref = m[1].toUpperCase();
    if (seen.has(ref)) continue;
    seen.add(ref);
    const start = Math.max(0, text.lastIndexOf("\n", m.index ?? 0) + 1);
    const endNl = text.indexOf("\n", (m.index ?? 0) + m[0].length);
    const line = text.slice(start, endNl === -1 ? undefined : endNl);
    const d = line.match(DATE);
    let date = `${month}-01`;
    if (d) date = d[1] ? `${d[1]}-${d[2].padStart(2, "0")}-${d[3].padStart(2, "0")}` : `${d[6]}-${d[5].padStart(2, "0")}-${d[4].padStart(2, "0")}`;
    const court = line.match(COURT)?.[1]?.trim() ?? "";
    const role = /مستمع|استماع/.test(line) ? "listener" : /ترافع|مرافعة|مترافع/.test(line) ? "pleading" : "assisting";
    out.push({ najizRef: ref, date, court, role });
  }
  return out.slice(0, 12);
}
