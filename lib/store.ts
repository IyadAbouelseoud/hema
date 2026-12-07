"use client";
// The only mutable state. Pages read through selectors; rules in lib/domain compute everything derived.
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  Attachment, AttachmentStatus, AuditEntry, Circular, Contact, OfficeHearing, SupportRequest, Inspection, Invitation, Justification, LicenceApplication, MatchRound, MonthlyReport, Placement, Message, Thread,
  Role, Seat, SessionClaim, Task, Trainee,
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
  inspections: Inspection[];
  placements: Placement[];
  invitations: Invitation[];
  matchRounds: MatchRound[];
  savedSeats: Record<string, string[]>;   // traineeId → saved seatIds
  licenceApps: LicenceApplication[];
  /** Offices the authority asked to publish seats from the capacity map. */
  seatCalls: { region: string; at: string; offices: number }[];
  audit: AuditEntry[];
  threads: Thread[];
  messages: Message[];
  circulars: Circular[];
  requests: SupportRequest[];
  hearings: OfficeHearing[];
  attachments: Attachment[];
}

const initial = (): DataState => structuredClone({
  trainees: seed.TRAINEES, seats: seed.SEATS, tasks: seed.TASKS, reports: seed.REPORTS,
  justifications: seed.JUSTIFICATIONS, contacts: seed.CONTACTS,
  inspections: seed.INSPECTIONS, placements: seed.PLACEMENTS, invitations: seed.INVITATIONS, matchRounds: seed.MATCH_ROUNDS,
  savedSeats: {}, licenceApps: seed.LICENCE_APPS, seatCalls: [], audit: [], threads: seed.THREADS, messages: seed.MESSAGES,
  circulars: seed.CIRCULARS, requests: seed.REQUESTS, hearings: seed.OFFICE_HEARINGS, attachments: seed.ATTACHMENTS,
});

interface Actions {
  reset: () => void;
  upsertReport: (r: MonthlyReport) => void;
  setReportStatus: (id: string, status: MonthlyReport["status"], note?: string, at?: string) => void;
  invite: (inv: Invitation) => void;
  setInvitationStatus: (id: string, status: Invitation["status"]) => void;
  updateTrainee: (id: string, patch: Partial<Trainee>) => void;
  addTask: (t: Task) => void;
  updateTask: (id: string, patch: Partial<Task>) => void;
  upsertSeat: (s: Seat) => void;
  upsertLicenceApp: (a: LicenceApplication) => void;
  addSeatCall: (c: DataState["seatCalls"][number]) => void;
  updateSession: (reportId: string, sessionId: string, patch: Partial<SessionClaim>) => void;
  addJustification: (j: Justification) => void;
  addContact: (c: Contact) => void;
  addInspection: (i: Inspection) => void;
  addPlacement: (p: Placement) => void;
  updatePlacement: (id: string, patch: Partial<Placement>) => void;
  updateInspection: (id: string, patch: Partial<Inspection>) => void;
  toggleSavedSeat: (traineeId: string, seatId: string) => void;
  setTraineeRanks: (roundId: string, traineeId: string, seatIds: string[]) => void;
  setSeatRanks: (roundId: string, seatId: string, traineeIds: string[]) => void;
  setMatchResult: (roundId: string, result: Record<string, string | null>) => void;
  addThread: (t: Thread, first?: Message) => void;
  updateThread: (id: string, patch: Partial<Thread>) => void;
  addMessage: (m: Message) => void;
  updateSessions: (patches: { reportId: string; sessionId: string; patch: Partial<SessionClaim> }[]) => void;
  markCircularRead: (id: string, accountId: string, at: string) => void;
  addCircular: (c: Circular) => void;
  addRequest: (r: SupportRequest) => void;
  addRequestEvent: (id: string, e: SupportRequest["events"][number]) => void;
  setHearingTrainees: (ref: string, traineeIds: string[]) => void;
  addAttachment: (a: Attachment) => void;
  reviewAttachment: (id: string, status: AttachmentStatus, by: string, at: string, note?: string) => void;
  log: (x: { actor: string; role: Role; action: string; refId: string; payload: unknown }) => Promise<void>;
}

export const useStore = create<DataState & Actions>()(persist((set, get) => ({
  ...initial(),
  reset: () => set(initial()),
  upsertReport: (r) => set((s) => ({ reports: [...s.reports.filter((x) => x.id !== r.id), r] })),
  setReportStatus: (id, status, note, at) => set((s) => {
    const report = s.reports.find((r) => r.id === id);
    return {
      reports: s.reports.map((r) => r.id === id ? { ...r, status, reviewNote: note ?? r.reviewNote, reviewedAt: at ?? r.reviewedAt } : r),
      // An approved report approves the plan tasks it lists.
      tasks: status === "approved" && report ? s.tasks.map((k) => report.taskIds.includes(k.id) ? { ...k, status: "approved" } : k) : s.tasks,
    };
  }),
  invite: (inv) => set((s) => ({ invitations: [...s.invitations, inv] })),
  setInvitationStatus: (id, status) => set((s) => ({ invitations: s.invitations.map((i) => i.id === id ? { ...i, status } : i) })),
  updateTrainee: (id, patch) => set((s) => ({ trainees: s.trainees.map((t) => t.id === id ? { ...t, ...patch } : t) })),
  addTask: (t) => set((s) => ({ tasks: [...s.tasks, t] })),
  updateTask: (id, patch) => set((s) => ({ tasks: s.tasks.map((k) => k.id === id ? { ...k, ...patch } : k) })),
  upsertSeat: (seat) => set((s) => ({ seats: s.seats.some((x) => x.id === seat.id) ? s.seats.map((x) => x.id === seat.id ? seat : x) : [...s.seats, seat] })),
  upsertLicenceApp: (a) => set((s) => ({ licenceApps: [...s.licenceApps.filter((x) => x.id !== a.id), a] })),
  addSeatCall: (c) => set((s) => ({ seatCalls: [...s.seatCalls, c] })),
  updateSession: (reportId, sessionId, patch) => set((s) => ({
    reports: s.reports.map((r) => r.id !== reportId ? r : { ...r, sessions: r.sessions.map((x) => x.id === sessionId ? { ...x, ...patch } : x) }),
  })),
  addJustification: (j) => set((s) => ({ justifications: [...s.justifications, j] })),
  addContact: (c) => set((s) => ({ contacts: [...s.contacts, c] })),
  addInspection: (i) => set((s) => ({ inspections: [...s.inspections, i] })),
  addPlacement: (p) => set((s) => ({ placements: [...s.placements, p] })),
  updatePlacement: (id, patch) => set((s) => ({ placements: s.placements.map((p) => p.id === id ? { ...p, ...patch } : p) })),
  updateInspection: (id, patch) => set((s) => ({ inspections: s.inspections.map((i) => i.id === id ? { ...i, ...patch } : i) })),
  toggleSavedSeat: (traineeId, seatId) => set((s) => {
    const cur = s.savedSeats[traineeId] ?? [];
    return { savedSeats: { ...s.savedSeats, [traineeId]: cur.includes(seatId) ? cur.filter((x) => x !== seatId) : [...cur, seatId] } };
  }),
  setTraineeRanks: (roundId, traineeId, seatIds) => set((s) => ({
    matchRounds: s.matchRounds.map((m) => m.id !== roundId ? m : { ...m, traineeRanks: { ...m.traineeRanks, [traineeId]: seatIds } }),
  })),
  setSeatRanks: (roundId, seatId, traineeIds) => set((s) => ({
    matchRounds: s.matchRounds.map((m) => m.id !== roundId ? m : { ...m, seatRanks: { ...m.seatRanks, [seatId]: traineeIds } }),
  })),
  setMatchResult: (roundId, result) => set((s) => ({
    matchRounds: s.matchRounds.map((m) => m.id !== roundId ? m : { ...m, result, status: "matched" }),
  })),
  addThread: (t, first) => set((s) => ({ threads: [...s.threads, t], messages: first ? [...s.messages, first] : s.messages })),
  updateThread: (id, patch) => set((s) => ({ threads: s.threads.map((t) => t.id === id ? { ...t, ...patch } : t) })),
  addMessage: (m) => set((s) => ({ messages: [...s.messages, m] })),
  updateSessions: (patches) => set((s) => ({
    reports: s.reports.map((r) => {
      const mine = patches.filter((p) => p.reportId === r.id);
      if (!mine.length) return r;
      return { ...r, sessions: r.sessions.map((x) => { const p = mine.find((y) => y.sessionId === x.id); return p ? { ...x, ...p.patch } : x; }) };
    }),
  })),
  markCircularRead: (id, accountId, at) => set((s) => ({ circulars: s.circulars.map((c) => c.id === id && !c.readBy[accountId] ? { ...c, readBy: { ...c.readBy, [accountId]: at } } : c) })),
  addCircular: (c) => set((s) => ({ circulars: [c, ...s.circulars] })),
  addRequest: (r) => set((s) => ({ requests: [r, ...s.requests] })),
  addRequestEvent: (id, e) => set((s) => ({ requests: s.requests.map((r) => r.id !== id ? r : { ...r, events: [...r.events, e], status: e.status ?? r.status }) })),
  setHearingTrainees: (ref, traineeIds) => set((s) => ({ hearings: s.hearings.map((h) => h.ref === ref ? { ...h, traineeIds } : h) })),
  addAttachment: (a) => set((s) => ({ attachments: [...s.attachments, a] })),
  reviewAttachment: (id, status, by, at, note) => set((s) => ({ attachments: s.attachments.map((a) => a.id === id ? { ...a, status, reviewedBy: by, reviewedAt: at, reviewNote: note } : a) })),
  log: async (x) => {
    const audit = await appendEntry(get().audit, { ...x, at: new Date().toISOString() });
    set({ audit });
  },
}), { name: "bunyan-data-v10" }));

export const initialData = initial;
