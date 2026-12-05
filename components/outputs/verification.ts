import { verifyChain } from "@/lib/crypto/chain";
import { fingerprint } from "@/lib/crypto/hash";
import type { AuditEntry } from "@/lib/types";

export const HEX_SHA256 = /^[0-9a-f]{64}$/i;

type JsonRecord = Record<string, unknown>;

function object(value: unknown): value is JsonRecord {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export async function readJson(file: File): Promise<unknown> {
  return JSON.parse(await file.text()) as unknown;
}

export function readDossier(data: unknown) {
  if (!object(data)) return null;
  const { fingerprint: savedHash, ...legacy } = data;
  const payload = object(data.payload) ? data.payload : legacy;
  if (!object(payload.caseFile) || !object(payload.analysis) ||
      !Array.isArray(payload.caseFile.events) || !Array.isArray(payload.analysis.findings)) return null;

  return { payload, savedHash: typeof savedHash === "string" ? savedHash.toLowerCase() : "" };
}

export async function verifyDossier(payload: JsonRecord, savedHash: string) {
  const actual = await fingerprint(payload);
  return { matches: actual === savedHash, actual };
}

export async function verifyAuditExport(data: unknown) {
  const entries = Array.isArray(data) ? data : object(data) ? data.entries : null;
  if (!Array.isArray(entries) || !entries.length) return null;

  const invalid = entries.findIndex((entry: unknown) => !object(entry));
  const payloads = object(data) && Array.isArray(data.payloads) ? data.payloads : undefined;
  const length = Math.min(invalid < 0 ? entries.length : invalid, payloads?.length ?? entries.length);
  const log = entries.slice(0, length) as AuditEntry[];
  const result = await verifyChain(log, payloads);
  if (!result.ok) return { state: "broken", seq: result.brokenAt } as const;
  if (length < entries.length || (payloads && payloads.length > entries.length)) {
    return { state: "broken", seq: length } as const;
  }

  const head = log.at(-1)!.hash;
  if (object(data) && data.head !== undefined && (typeof data.head !== "string" || data.head.toLowerCase() !== head)) {
    return { state: "head-mismatch", head } as const;
  }
  return { state: "intact", head } as const;
}
