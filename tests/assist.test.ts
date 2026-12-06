import { describe, expect, it } from "vitest";
import { extractSessionsByRules } from "@/lib/ai/assist";

describe("session extraction fallback", () => {
  it("finds Najiz references with date, court and role on the same line", () => {
    const text = "حضرت جلسة رقم JD-4471-20519 بتاريخ 2026-11-09 في المحكمة التجارية بجدة بصفة مساعد.\nوجلسة JD-4471-21002 يوم 26/11/2026 في المحكمة العامة بجدة مستمعًا.";
    const out = extractSessionsByRules(text, "2026-11");
    expect(out).toHaveLength(2);
    expect(out[0]).toMatchObject({ najizRef: "JD-4471-20519", date: "2026-11-09", role: "assisting" });
    expect(out[0].court).toContain("المحكمة التجارية");
    expect(out[1]).toMatchObject({ najizRef: "JD-4471-21002", date: "2026-11-26", role: "listener" });
  });
  it("never invents a session when no reference is written", () => {
    expect(extractSessionsByRules("حضرت جلستين هذا الشهر", "2026-11")).toEqual([]);
  });
});
