import type { AuditEntry, Role } from "@/lib/types";
import { canonicalize } from "./canonical";
import { sha256Hex } from "./hash";

// Tamper-evident append-only log (blueprint-v2 §8). Each entry commits to the previous one,
// so editing, deleting or reordering any past entry breaks every later hash.
// It proves the log is UNCHANGED since each entry was written — not that its content is true.

export const GENESIS = "0".repeat(64);

const headerOf = (e: Omit<AuditEntry, "hash">) =>
  canonicalize({ seq: e.seq, at: e.at, actor: e.actor, role: e.role, action: e.action, refId: e.refId, payloadHash: e.payloadHash, prevHash: e.prevHash });

export async function appendEntry(log: AuditEntry[], x: { at: string; actor: string; role: Role; action: string; refId: string; payload: unknown }): Promise<AuditEntry[]> {
  const prev = log[log.length - 1];
  const base = { seq: log.length, at: x.at, actor: x.actor, role: x.role, action: x.action, refId: x.refId,
    payloadHash: await sha256Hex(canonicalize(x.payload)), prevHash: prev ? prev.hash : GENESIS };
  return [...log, { ...base, hash: await sha256Hex(headerOf(base)) }];
}

/** Returns the first broken seq, or null if the whole chain is intact. Pass payloads to also check content. */
export async function verifyChain(log: AuditEntry[], payloads?: unknown[]): Promise<{ ok: boolean; brokenAt: number | null }> {
  let prev = GENESIS;
  for (let i = 0; i < log.length; i++) {
    const e = log[i];
    if (e.seq !== i || e.prevHash !== prev || e.hash !== await sha256Hex(headerOf(e))) return { ok: false, brokenAt: i };
    if (payloads && e.payloadHash !== await sha256Hex(canonicalize(payloads[i]))) return { ok: false, brokenAt: i };
    prev = e.hash;
  }
  return { ok: true, brokenAt: null };
}

export const CHAIN_NOTE_AR = "السجل المتسلسل يثبت أن الوقائع لم تُعدَّل أو تُحذف بعد تسجيلها، ولا يثبت صحة محتواها";

export function exportChain(log: AuditEntry[], payloads?: unknown[]): Blob {
  return new Blob([JSON.stringify({ entries: log, payloads, head: log.at(-1)?.hash }, null, 2)], { type: "application/json" });
}

/** Change only the selected timestamp and leave the original log intact. */
export function tamperDemo(log: AuditEntry[], seq: number): AuditEntry[] {
  return log.map((entry) => entry.seq === seq
    ? { ...entry, at: new Date(new Date(entry.at).getTime() + 1000).toISOString() }
    : entry);
}
