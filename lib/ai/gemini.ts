import { z } from "zod";

// Minimal Gemini REST client (no SDK dependency). Server-only: reads GEMINI_API_KEY from env.
// Docs: https://ai.google.dev/api/generate-content — structured output via responseMimeType + responseJsonSchema.
export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";

type Part = { text: string } | { inline_data: { mime_type: string; data: string } };

export async function geminiJson<T extends z.ZodType>(schema: T, parts: Part[], opts: { timeoutMs?: number } = {}): Promise<z.infer<T> | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      contents: [{ role: "user", parts }],
      generationConfig: {
        responseMimeType: "application/json",
        responseJsonSchema: z.toJSONSchema(schema),
        temperature: 0,
        ...(GEMINI_MODEL === "gemini-3.8-flash" && { thinkingConfig: { thinkingLevel: "LOW" } }),
      },
    }),
    signal: AbortSignal.timeout(opts.timeoutMs ?? 45_000),
  });
  if (!res.ok) throw new Error(`gemini_http_${res.status}`);
  const data = await res.json() as { candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[] };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  const parsed = schema.safeParse(JSON.parse(text || "null"));
  return parsed.success ? parsed.data : null;
}
