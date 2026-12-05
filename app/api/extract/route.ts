import { NextResponse } from "next/server";
import { ExtractRequest, ExtractSchema, type ExtractResponse } from "@/lib/ai/schema";
import { FALLBACK, UNKNOWN } from "@/lib/ai/fallback";
import { geminiJson } from "@/lib/ai/gemini";

// Owner: M4. AI suggests; the trainee confirms in the UI. Fictional docs only.
// Provider: Gemini (decision by M6, 2026-12-05). Without GEMINI_API_KEY or on any error → offline fallback.
const PROMPT = `You read ONE image of a Saudi bank receipt, bank statement line, or chat message (fictional demo data).
Extract only what is visibly present. Do not guess. Use null when a field is not visible.
date: ISO yyyy-mm-dd. amount: number in SAR without separators. direction: "out" if money left the account holder, "in" if received.
mentionsReturnRequest: true only if the text asks the reader to give/return/transfer money back.`;

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_BASE64 = Math.ceil(MAX_FILE_BYTES / 3) * 4;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG_SIGNATURE = Buffer.from([0xff, 0xd8, 0xff]);

export async function POST(req: Request) {
  const parsed = ExtractRequest.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const { filename, mime, base64 } = parsed.data;
  if (base64.length > MAX_BASE64) return NextResponse.json({ error: "too_large" }, { status: 413 });
  const bytes = Buffer.from(base64, "base64");
  if (bytes.length > MAX_FILE_BYTES) return NextResponse.json({ error: "too_large" }, { status: 413 });
  const signature = mime === "image/png" ? PNG_SIGNATURE : JPEG_SIGNATURE;
  if (bytes.toString("base64") !== base64 || !bytes.subarray(0, signature.length).equals(signature)) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const fallback = (): ExtractResponse => ({
    suggestion: Object.hasOwn(FALLBACK, filename) ? FALLBACK[filename] : UNKNOWN,
    mode: "fallback",
  });

  try {
    const out = await geminiJson(ExtractSchema, [{ inline_data: { mime_type: mime, data: base64 } }, { text: PROMPT }]);
    if (!out) return NextResponse.json(fallback());
    return NextResponse.json({ suggestion: out, mode: "gemini" } satisfies ExtractResponse);
  } catch {
    console.error("[extract] Gemini request failed; using fallback");
    return NextResponse.json(fallback());
  }
}
