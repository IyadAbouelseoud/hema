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

const MAX_BASE64 = 7_000_000; // ≈ 5 MB file

export async function POST(req: Request) {
  const parsed = ExtractRequest.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const { filename, mime, base64 } = parsed.data;
  if (base64.length > MAX_BASE64) return NextResponse.json({ error: "too_large" }, { status: 413 });
  const fallback = (): ExtractResponse => ({ suggestion: FALLBACK[filename] ?? UNKNOWN, mode: "fallback" });

  try {
    const out = await geminiJson(ExtractSchema, [{ inline_data: { mime_type: mime, data: base64 } }, { text: PROMPT }]);
    if (!out) return NextResponse.json(fallback());
    return NextResponse.json({ suggestion: out, mode: "gemini" } satisfies ExtractResponse);
  } catch (err) {
    console.error("[extract] falling back:", (err as Error).message);
    return NextResponse.json(fallback());
  }
}
