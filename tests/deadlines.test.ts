import { describe, expect, it } from "vitest";
import { deadline, freeSlots, planProgress, profileChecks, seatFit } from "@/lib/domain/rules";
import { PLANS, REPORTS, SEATS, SUPERVISORS, TASKS, TRAINEES } from "@/lib/data/seed";

const now = new Date("2026-12-07T09:00:00+03:00");
const t = (id: string) => TRAINEES.find((x) => x.id === id)!;

describe("task deadlines", () => {
  it("reads Riyadh time and flags the 48-hour window", () => {
    expect(deadline({ due: "2026-12-08", dueTime: "09:00", status: "assigned" }, now).state).toBe("soon");
    expect(deadline({ due: "2026-12-20", dueTime: "09:00", status: "assigned" }, now).state).toBe("later");
    expect(deadline({ due: "2026-12-04", dueTime: "17:00", status: "in_progress" }, now).state).toBe("overdue");
  });
  it("closes a task once it is handed in, even after the deadline", () => {
    expect(deadline({ due: "2026-12-01", status: "done" }, now).state).toBe("closed");
  });
});

describe("plan progress", () => {
  it("counts only tasks handed in or approved", () => {
    const plan = PLANS[0];
    const open = TASKS.filter((k) => k.traineeId === "t1" && (k.status === "assigned" || k.status === "in_progress"));
    const base = planProgress(plan, [], []);
    const withOpen = planProgress(plan, open, []);
    expect(withOpen.map((p) => p.done)).toEqual(base.map((p) => p.done));
  });
  it("gives the licensing trainee every plan item", () => {
    const prog = planProgress(PLANS[0], TASKS.filter((k) => k.traineeId === "t10"), REPORTS.filter((r) => r.traineeId === "t10"));
    expect(prog.every((p) => p.done >= p.item.requiredCount)).toBe(true);
  });
});

describe("seat fit and capacity", () => {
  it("never scores above 3 and gives a reason for each point", () => {
    for (const s of SEATS) {
      const f = seatFit(s, t("t4"));
      expect(f.level).toBeLessThanOrEqual(3);
      expect(f.reasons.length).toBeGreaterThanOrEqual(f.level);
    }
  });
  it("counts free supervisor places without going negative", () => {
    const n = freeSlots(SUPERVISORS, TRAINEES);
    expect(n).toBeGreaterThanOrEqual(0);
    expect(n).toBeLessThanOrEqual(SUPERVISORS.reduce((a, s) => a + s.traineeCap, 0));
  });
  it("lists what a profile still misses", () => {
    const checks = profileChecks({ ...t("t4"), headline: "" });
    expect(checks.find((c) => c.key === "headline")?.done).toBe(false);
  });
});
