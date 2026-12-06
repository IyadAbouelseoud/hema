"use client";
// The only mutable state. Pages read through selectors; rules in lib/domain compute everything derived.
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  AuditEntry, ConfidentialReport, Contact, Inspection, Invitation, Justification, MatchRound, MonthlyReport,
  Role, Seat, Task, Trainee,
} from "@/lib/domain/types";
import * as seed from "@/lib/data/seed";
import { appendEntry } from "@/lib/crypto/chain";

export interface DataState {
  trainees: Trainee[];
  seats: Seat[];
  tasks: Task[];
  reports: MonthlyReport[];
  justifications: Justification[];
  contacts: Contact[];
  confidential: ConfidentialReport[];
  inspections: Inspection[];
  invitations: Invitation[];
  matchRounds: MatchRound[];
  audit: AuditEntry[];
}

const initial = (): DataState => structuredClone({
  trainees: seed.TRAINEES, seats: seed.SEATS, tasks: seed.TASKS, reports: seed.REPORTS,
  justifications: seed.JUSTIFICATIONS, contacts: seed.CONTACTS, confidential: seed.CONFIDENTIAL,
  inspections: seed.INSPECTIONS, invitations: seed.INVITATIONS, matchRounds: seed.MATCH_ROUNDS, audit: [],
});

interface Actions {
  reset: () => void;
  upsertReport: (r: MonthlyReport) => void;
  setReportStatus: (id: string, status: MonthlyReport["status"], note?: string, at?: string) => void;
  invite: (inv: Invitation) => void;
  log: (x: { actor: string; role: Role; action: string; refId: string; payload: unknown }) => Promise<void>;
}

export const useStore = create<DataState & Actions>()(persist((set, get) => ({
  ...initial(),
  reset: () => set(initial()),
  upsertReport: (r) => set((s) => ({ reports: [...s.reports.filter((x) => x.id !== r.id), r] })),
  setReportStatus: (id, status, note, at) => set((s) => ({
    reports: s.reports.map((r) => r.id === id ? { ...r, status, reviewNote: note ?? r.reviewNote, reviewedAt: at ?? r.reviewedAt } : r),
  })),
  invite: (inv) => set((s) => ({ invitations: [...s.invitations, inv] })),
  log: async (x) => {
    const audit = await appendEntry(get().audit, { ...x, at: new Date().toISOString() });
    set({ audit });
  },
}), { name: "bunyan-data-v1" }));

/**
 * The office/supervisor view of the data. Confidential reports are removed here, at the source,
 * so no office page can ever read them (tested in tests/store.test.ts).
 */
export function officeView<T extends DataState>(s: T): Omit<T, "confidential"> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { confidential: _hidden, ...rest } = s;
  return rest;
}

export const initialData = initial;
