import type { Analysis, CaseFile } from "@/lib/types";

/** Sorted keys, no whitespace, attachment bytes replaced by their sha256 (blueprint §9). */
export function canonicalize(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalize).join(",")}]`;
  const obj = value as Record<string, unknown>;
  return `{${Object.keys(obj).filter((k) => obj[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonicalize(obj[k])}`).join(",")}}`;
}

export function fileBundle(c: CaseFile, a: Analysis) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  return { caseFile: { ...c, attachments: c.attachments.map(({ dataUrl: _d, ...rest }) => rest) }, analysis: a };
}
