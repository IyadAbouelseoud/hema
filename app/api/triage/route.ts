import { NextResponse } from "next/server";
import { geminiJson } from "@/lib/ai/gemini";
import { TriageAiSchema, TriageRequest, type TriageAi } from "@/lib/ai/triage-schema";

// Owner: M4. Optional AI polish of a rules-based triage. The client calls triageComplaint() first and sends its result here.
// The AI NEVER decides: no reject, no score. On no key / error → returns the rules text unchanged (mode "rules").
const PROMPT = `أنت مساعد فرز شكاوى في منصة حكومية لحماية المحامين المتدربين (بيانات افتراضية).
اكتب ملخصًا محايدًا قصيرًا للشكوى دون إصدار حكم ودون اتهام أحد، ثم صغ ما ينقص الشكوى (إن وجد) بلغة لطيفة وبسيطة موجهة للمتدرب.
لا تخترع وقائع أو مواد نظامية. لا تقترح رفض الشكوى أبدًا.`;

export async function POST(req: Request) {
  const contentType = req.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const raw = await req.arrayBuffer().catch(() => null);
  if (!raw) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  if (raw.byteLength > 64 * 1024) return NextResponse.json({ error: "too_large" }, { status: 413 });
  const parsed = TriageRequest.safeParse(await new Response(raw).json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const { complaint, rules } = parsed.data;
  const fallback = { ai: { summaryAr: rules.summaryAr, missingAr: rules.missingAr, toneFlag: "calm" } satisfies TriageAi, mode: "rules" as const };
  try {
    const ai = await geminiJson(TriageAiSchema, [{ text: `${PROMPT}\n\nنص الشكوى:\n${complaint.narrativeAr}\n\nما رصدته القواعد:\n${rules.summaryAr}\nالناقص حسب القواعد:\n- ${rules.missingAr.join("\n- ") || "لا شيء"}` }]);
    return NextResponse.json(ai ? { ai, mode: "gemini" as const } : fallback);
  } catch {
    console.error("[triage] Gemini request failed; using rules");
    return NextResponse.json(fallback);
  }
}
