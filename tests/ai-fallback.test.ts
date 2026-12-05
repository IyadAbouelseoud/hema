import { readFileSync } from "node:fs";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST as extract } from "@/app/api/extract/route";
import { POST as triage } from "@/app/api/triage/route";

const post = (body: unknown) => new Request("http://localhost", {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
});

beforeEach(() => {
  vi.stubEnv("GEMINI_API_KEY", "");
  vi.stubGlobal("fetch", vi.fn(() => { throw new Error("Unexpected fetch"); }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("extracts the fictional November receipt without Gemini", async () => {
  const base64 = readFileSync(new URL("../public/demo-docs/receipt-nov.png", import.meta.url)).toString("base64");
  const response = await extract(post({ filename: "receipt-nov.png", mime: "image/png", base64 }));
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({
    mode: "fallback", suggestion: { amount: 3000, date: "2026-11-28", direction: "out" },
  });
  expect(fetch).not.toHaveBeenCalled();
});

it("rejects bytes that do not match the declared image type", async () => {
  const response = await extract(post({ filename: "receipt-nov.png", mime: "image/png", base64: "YWJj" }));
  expect(response.status).toBe(400);
});

it("returns the original rules text without Gemini", async () => {
  const rules = { completeness: 20, summaryAr: "شكوى افتراضية", missingAr: ["أضف دليلًا"] };
  const response = await triage(post({ complaint: { id: "demo", category: "hours", narrativeAr: "نص افتراضي" }, rules }));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ mode: "rules", ai: { summaryAr: rules.summaryAr, missingAr: rules.missingAr, toneFlag: "calm" } });
  expect(fetch).not.toHaveBeenCalled();
});

it("rejects oversized image data before calling Gemini", async () => {
  const base64 = "A".repeat(Math.ceil((5 * 1024 * 1024 + 1) / 3) * 4);
  const response = await extract(post({ filename: "receipt-nov.png", mime: "image/png", base64 }));
  expect(response.status).toBe(413);
  expect(fetch).not.toHaveBeenCalled();
});

it("rejects unsupported triage media and oversized JSON", async () => {
  const wrongType = new Request("http://localhost", { method: "POST", body: "{}" });
  expect((await triage(wrongType)).status).toBe(400);
  expect((await triage(post({ body: "a".repeat(64 * 1024) }))).status).toBe(413);
  expect(fetch).not.toHaveBeenCalled();
});
