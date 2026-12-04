import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { NextResponse } from "next/server";
import { ExtractRequest, ExtractSchema, type ExtractResponse } from "@/lib/ai/schema";
import { FALLBACK, UNKNOWN } from "@/lib/ai/fallback";

// Owner: M4. The ONLY server call. AI suggests; the trainee confirms in the UI. Fictional docs only.
const PROMPT = `You read ONE image of a Saudi bank receipt, bank statement line, or chat message (fictional demo data).
Extract only what is visibly present. Do not guess. Use null when a field is not visible.
date: ISO yyyy-mm-dd. amount: number in SAR without separators. direction: "out" if money left the account holder, "in" if received.
mentionsReturnRequest: true only if the text asks the reader to give/return/transfer money back.`;

export async function POST(req: Request) {
  const parsed = ExtractRequest.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const { filename, mime, base64 } = parsed.data;
  const fallback = (): ExtractResponse => ({ suggestion: FALLBACK[filename] ?? UNKNOWN, mode: "fallback" });

  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json(fallback());
  try {
    const client = new Anthropic();
    const msg = await client.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 2048,
      output_config: { format: zodOutputFormat(ExtractSchema), effort: "low" },
      messages: [{ role: "user", content: [
        { type: "image", source: { type: "base64", media_type: mime, data: base64 } },
        { type: "text", text: PROMPT },
      ] }],
    });
    if (msg.stop_reason === "refusal" || !msg.parsed_output) return NextResponse.json(fallback());
    return NextResponse.json({ suggestion: msg.parsed_output, mode: "anthropic" } satisfies ExtractResponse);
  } catch (err) {
    console.error("[extract] falling back:", (err as Error).message);
    return NextResponse.json(fallback());
  }
}
