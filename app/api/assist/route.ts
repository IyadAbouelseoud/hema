import { NextResponse } from "next/server";
import { geminiJson } from "@/lib/ai/gemini";
import { AssistRequest, ExtractResult, extractSessionsByRules, type AssistResponse } from "@/lib/ai/assist";

// AI assists, humans decide: this route returns suggestions only (no statuses, no verdicts).
// Without GEMINI_API_KEY, or on any model error, it answers with the rules fallback.
export async function POST(req: Request) {
  const parsed = AssistRequest.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  const body = parsed.data;

  let ai: { sessions: AssistResponse["sessions"] } | null = null;
  try {
    ai = await geminiJson(ExtractResult, [{
      text: `استخرج الجلسات القضائية المذكورة في نص تقرير متدرب محاماة لشهر ${body.month}. لكل جلسة: رقم الجلسة في ناجز كما ورد (najizRef)، والتاريخ بصيغة YYYY-MM-DD، واسم المحكمة، والصفة (listener للمستمع، assisting للمساعد، pleading للمترافع). لا تخترع جلسة غير مذكورة. النص:\n${body.text}`,
    }], { timeoutMs: 20_000 });
  } catch { ai = null; }
  const res: AssistResponse = ai
    ? { kind: "extract", mode: "gemini", sessions: ai.sessions }
    : { kind: "extract", mode: "rules", sessions: extractSessionsByRules(body.text, body.month) };
  return NextResponse.json(res);
}
