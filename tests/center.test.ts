import { describe, expect, it } from "vitest";
import { circularsFor, daysUntil, requestDueBy, toIcs } from "@/lib/domain/rules";

describe("circulars, requests and calendar", () => {
  it("shows a circular only to its audience", () => {
    const all = [{ audience: "trainee" as const, publishedAt: "2026-12-01" }, { audience: "office" as const, publishedAt: "2026-12-02" }, { audience: "all" as const, publishedAt: "2026-12-03" }];
    expect(circularsFor(all, "trainee").map((c) => c.audience)).toEqual(["all", "trainee"]);
    expect(circularsFor(all, "authority")).toHaveLength(3);
  });
  it("sets the reply due date and counts days left", () => {
    expect(requestDueBy("2026-12-02T09:00:00Z")).toBe("2026-12-07");
    expect(daysUntil("2026-12-07", new Date("2026-12-06T22:00:00Z"))).toBe(1);
  });
  it("writes Riyadh times as UTC in the calendar file", () => {
    const ics = toIcs([{ uid: "x", title: "جلسة، تجارية", date: "2026-12-08", time: "09:00" }], new Date("2026-12-01T00:00:00Z"));
    expect(ics).toContain("DTSTART:20261208T060000Z");
    expect(ics).toContain("SUMMARY:جلسة\\، تجارية".replace("\\،", "،"));
  });
});
