import type { Attachment } from "@/lib/types";
import { canonicalize } from "./canonical";

const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

export async function sha256Hex(data: string | ArrayBuffer): Promise<string> {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
  return hex(await globalThis.crypto.subtle.digest("SHA-256", bytes));
}

/** Fingerprint of any JSON value via its canonical form. */
export const fingerprint = (value: unknown) => sha256Hex(canonicalize(value));

export const FINGERPRINT_NOTE_AR = "البصمة تتحقق من مطابقة النسخة للبصمة المحفوظة";

/** Hash the original bytes and keep a browser preview separate from the fingerprint. */
export async function hashFile(file: File): Promise<Attachment> {
  const sha256 = await sha256Hex(await file.arrayBuffer());
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
  return { id: globalThis.crypto.randomUUID(), name: file.name, mime: file.type || "application/octet-stream", sha256, dataUrl };
}

export function verifyUrl(hash: string, origin: string): string {
  const url = new URL("/verify", origin);
  url.searchParams.set("h", hash);
  return url.href;
}
