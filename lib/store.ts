"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CaseFile, FactEvent } from "@/lib/types";
import { SARA_DEMO_START } from "@/lib/fixtures/sara";

// Owner: M1. Single client store. No server persistence (blueprint §3).
interface State {
  cases: Record<string, CaseFile>;
  upsertCase: (c: CaseFile) => void;
  addEvent: (caseId: string, e: FactEvent) => void;
  updateEvent: (caseId: string, e: FactEvent) => void;
  removeEvent: (caseId: string, eventId: string) => void;
  resetDemo: () => void; // «إعادة تعيين البيانات التجريبية»
}

const seed = () => ({ [SARA_DEMO_START.id]: structuredClone(SARA_DEMO_START) });
const patch = (s: State, id: string, f: (c: CaseFile) => CaseFile) => ({ cases: { ...s.cases, [id]: f(s.cases[id]) } });

export const useCaseStore = create<State>()(persist((set) => ({
  cases: seed(),
  upsertCase: (c) => set((s) => ({ cases: { ...s.cases, [c.id]: c } })),
  addEvent: (id, e) => set((s) => patch(s, id, (c) => ({ ...c, events: [...c.events, e] }))),
  updateEvent: (id, e) => set((s) => patch(s, id, (c) => ({ ...c, events: c.events.map((x) => (x.id === e.id ? e : x)) }))),
  removeEvent: (id, eid) => set((s) => patch(s, id, (c) => ({ ...c, events: c.events.filter((x) => x.id !== eid) }))),
  resetDemo: () => set({ cases: seed() }),
}), { name: "insaf-store-v1" }));
