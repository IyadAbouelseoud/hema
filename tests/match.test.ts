import { describe, expect, it } from "vitest";
import { deferredAcceptance, isStable } from "@/lib/domain/match";
import { MATCH_ROUNDS, SEATS } from "@/lib/data/seed";

describe("deferred acceptance", () => {
  it("gives the trainee-optimal stable match on the classic example", () => {
    const input = {
      traineeRanks: { a: ["X", "Y"], b: ["X", "Y"] },
      seatRanks: { X: ["b", "a"], Y: ["a", "b"] },
      capacity: { X: 1, Y: 1 },
    };
    const { result } = deferredAcceptance(input);
    expect(result).toEqual({ a: "Y", b: "X" });
    expect(isStable(input, result)).toBe(true);
  });

  it("respects capacity and leaves unacceptable pairs unmatched", () => {
    const input = { traineeRanks: { a: ["X"], b: ["X"], c: ["X"] }, seatRanks: { X: ["c", "a"] }, capacity: { X: 1 } };
    const { result } = deferredAcceptance(input);
    expect(result).toEqual({ a: null, b: null, c: "X" });
    expect(isStable(input, result)).toBe(true);
  });

  it("produces a stable match for the seeded round", () => {
    const r = MATCH_ROUNDS[0];
    const input = { traineeRanks: r.traineeRanks, seatRanks: r.seatRanks, capacity: Object.fromEntries(SEATS.map((s) => [s.id, s.openings])) };
    const { result } = deferredAcceptance(input);
    expect(isStable(input, result)).toBe(true);
    const counts: Record<string, number> = {};
    for (const s of Object.values(result)) if (s) counts[s] = (counts[s] ?? 0) + 1;
    for (const [seat, n] of Object.entries(counts)) expect(n).toBeLessThanOrEqual(input.capacity[seat]);
  });

  it("is not improved for a trainee by misreporting (spot check)", () => {
    const seatRanks = { X: ["b", "a"], Y: ["a", "b"] };
    const capacity = { X: 1, Y: 1 };
    const honest = deferredAcceptance({ traineeRanks: { a: ["X", "Y"], b: ["Y", "X"] }, seatRanks, capacity }).result;
    const lie = deferredAcceptance({ traineeRanks: { a: ["Y"], b: ["Y", "X"] }, seatRanks, capacity }).result;
    const rank = (s: string | null) => (s ? ["X", "Y"].indexOf(s) : 9);
    expect(rank(honest.a)).toBeLessThanOrEqual(rank(lie.a));
  });
});
