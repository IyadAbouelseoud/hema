import { canonicalize } from "./canonical";

const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

export async function sha256Hex(data: string | ArrayBuffer): Promise<string> {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
  return hex(await globalThis.crypto.subtle.digest("SHA-256", bytes));
}

/** Fingerprint of any JSON value via its canonical form. */
export const fingerprint = (value: unknown) => sha256Hex(canonicalize(value));

export const FINGERPRINT_NOTE_AR = "البصمة تتحقق من مطابقة النسخة للبصمة المحفوظة";
