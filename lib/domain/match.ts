// Trainee-proposing deferred acceptance (Gale–Shapley, many-to-one).
// Properties we rely on in the pitch: stable (no trainee and seat both prefer each other over their result)
// and strategy-proof for trainees (ranking honestly is always best). Rank lists stay confidential.

export interface MatchInput {
  traineeRanks: Record<string, string[]>;   // traineeId → seatIds, most wanted first
  seatRanks: Record<string, string[]>;      // seatId → traineeIds, most wanted first (unlisted = unacceptable)
  capacity: Record<string, number>;         // seatId → openings
}

export interface MatchStep { traineeId: string; seatId: string; accepted: boolean; displaced?: string }

export function deferredAcceptance(input: MatchInput): { result: Record<string, string | null>; steps: MatchStep[] } {
  const { traineeRanks, seatRanks, capacity } = input;
  const nextChoice: Record<string, number> = {};
  const held: Record<string, string[]> = {};
  const rankOf = (seat: string, trainee: string) => {
    const i = (seatRanks[seat] ?? []).indexOf(trainee);
    return i === -1 ? Infinity : i;
  };
  const free = Object.keys(traineeRanks).sort();
  const steps: MatchStep[] = [];
  for (const t of free) nextChoice[t] = 0;

  while (free.length) {
    const t = free.shift()!;
    const list = traineeRanks[t] ?? [];
    if (nextChoice[t] >= list.length) continue;              // list exhausted: stays unmatched
    const seat = list[nextChoice[t]++];
    if (rankOf(seat, t) === Infinity || !(capacity[seat] > 0)) { steps.push({ traineeId: t, seatId: seat, accepted: false }); free.push(t); continue; }
    const pool = [...(held[seat] ?? []), t].sort((a, b) => rankOf(seat, a) - rankOf(seat, b));
    const keep = pool.slice(0, capacity[seat]);
    const out = pool.slice(capacity[seat]);
    held[seat] = keep;
    if (out.includes(t)) { steps.push({ traineeId: t, seatId: seat, accepted: false }); free.push(t); continue; }
    steps.push({ traineeId: t, seatId: seat, accepted: true, displaced: out[0] });
    for (const d of out) free.push(d);
  }

  const result: Record<string, string | null> = {};
  for (const t of Object.keys(traineeRanks)) result[t] = null;
  for (const [seat, ts] of Object.entries(held)) for (const t of ts) result[t] = seat;
  return { result, steps };
}

/** True if no trainee–seat pair would both rather be together than with their result. */
export function isStable(input: MatchInput, result: Record<string, string | null>): boolean {
  const { traineeRanks, seatRanks, capacity } = input;
  const assigned: Record<string, string[]> = {};
  for (const [t, s] of Object.entries(result)) if (s) (assigned[s] ??= []).push(t);
  for (const [t, prefs] of Object.entries(traineeRanks)) {
    const current = result[t];
    const cutoff = current ? prefs.indexOf(current) : prefs.length;
    for (const seat of prefs.slice(0, cutoff)) {
      const ranks = seatRanks[seat] ?? [];
      if (!ranks.includes(t)) continue;
      const holders = assigned[seat] ?? [];
      if (holders.length < (capacity[seat] ?? 0)) return false;
      if (holders.some((h) => ranks.indexOf(h) > ranks.indexOf(t))) return false;
    }
  }
  return true;
}
