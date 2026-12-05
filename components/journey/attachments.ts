import { sha256Hex } from "@/lib/crypto/hash";
import type { Attachment } from "@/lib/types";

export const MAX_IMAGE_BYTES = 5_000_000;
export const imageTypes = ["image/png", "image/jpeg"] as const;

export async function attachmentFor(file: File): Promise<Attachment> {
  return { id: crypto.randomUUID(), name: file.name, mime: file.type, sha256: await sha256Hex(await file.arrayBuffer()) };
}

export function dataUrlFor(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject();
    reader.readAsDataURL(file);
  });
}
