"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { appendEntry } from "@/lib/crypto/chain";
import { SARA_DEMO_START } from "@/lib/fixtures/sara";
import type { Attachment, AuditEntry, CaseFile, FactEvent, HoursStatement } from "@/lib/types";

type AuditInput = Parameters<typeof appendEntry>[1];
type PendingEntry = { caseId: string; entry: AuditInput };

// Owner: M1. Single client store. No server persistence (blueprint §3).
interface State {
  cases: Record<string, CaseFile>;
  activeCaseId?: string;
  rightsEnabled: boolean;
  dismissedTipDate?: string;
  relocationStatements: Record<string, HoursStatement>;
  auditByCase: Record<string, AuditEntry[]>;
  auditPending: PendingEntry[];
  flushAudit: () => Promise<void>;
  saveRelocationStatement: (id: string, statement: HoursStatement) => void;
  setRightsEnabled: (enabled: boolean) => void;
  dismissTip: (date: string) => void;
  completeAttendance: (caseId: string, attendance: FactEvent, report: FactEvent) => void;
  declarePayday: (caseId: string, event: FactEvent) => void;
  setActiveCase: (id: string) => void;
  upsertCase: (c: CaseFile) => void;
  addEvent: (caseId: string, e: FactEvent, attachment?: Attachment) => void;
  updateEvent: (caseId: string, e: FactEvent) => void;
  removeEvent: (caseId: string, eventId: string) => void;
  resetDemo: () => void;
}

const seed = () => ({ [SARA_DEMO_START.id]: structuredClone(SARA_DEMO_START) });

function audited(c: CaseFile, action: string, e: FactEvent, attachment?: Attachment): PendingEntry {
  return {
    caseId: c.id,
    entry: {
      at: new Date().toISOString(), actor: c.traineeAlias, role: "trainee",
      action, refId: e.id, payload: { event: e, attachmentHash: attachment?.sha256 },
    },
  };
}

export const useCaseStore = create<State>()(persist((set, get) => {
  let flushing: Promise<void> | undefined;

  // Persist the pending entry with the fact. Refreshing during a hash can resume the append.
  async function drainAudit() {
    while (get().auditPending.length) {
      const pending = get().auditPending[0];
      const { caseId, entry } = pending;
      const audit = await appendEntry(get().auditByCase[caseId] ?? [], entry);
      set((s) => s.auditPending[0] === pending ? {
        auditPending: s.auditPending.slice(1),
        auditByCase: { ...s.auditByCase, [caseId]: audit },
      } : s);
    }
  }

  function flushAudit() {
    return flushing ??= drainAudit().catch((error) => {
      console.error("[trainee audit] append failed", error);
    }).finally(() => { flushing = undefined; });
  }

  function patch(id: string, change: (c: CaseFile) => { file: CaseFile; entries?: PendingEntry[] } | undefined) {
    set((s) => {
      const c = s.cases[id];
      const next = c && change(c);
      if (!next) return s;
      return {
        cases: { ...s.cases, [id]: next.file },
        auditPending: [...s.auditPending, ...(next.entries ?? [])],
      };
    });
    if (get().auditPending.length) void flushAudit();
  }

  return {
    cases: seed(),
    rightsEnabled: true,
    relocationStatements: {},
    auditByCase: {},
    auditPending: [],
    flushAudit,
    saveRelocationStatement: (id, statement) => set((s) => ({
      relocationStatements: { ...s.relocationStatements, [id]: statement },
    })),
    setRightsEnabled: (enabled) => set({ rightsEnabled: enabled }),
    dismissTip: (date) => set({ dismissedTipDate: date }),
    completeAttendance: (id, attendance, report) => patch(id, (c) => {
      if (!c.events.some((e) => e.id === attendance.id && e.attendance && !e.attendance.checkOut) || c.events.some((e) => e.id === report.id)) return;
      return {
        file: { ...c, events: [...c.events.map((e) => e.id === attendance.id ? attendance : e), report] },
        entries: [audited(c, "attendance.checkout", attendance), audited(c, "report.confirmed", report)],
      };
    }),
    declarePayday: (id, event) => patch(id, (c) => {
      const month = event.payday?.month;
      if (!month) return;
      return {
        file: { ...c, events: [...c.events.filter((e) => e.payday?.month !== month), event] },
        entries: [audited(c, "payday.confirmed", event)],
      };
    }),
    setActiveCase: (id) => set({ activeCaseId: id }),
    upsertCase: (c) => set((s) => ({ cases: { ...s.cases, [c.id]: c } })),
    addEvent: (id, e, attachment) => patch(id, (c) => c.events.some((x) => x.id === e.id) ? undefined : {
      file: { ...c, events: [...c.events, e], attachments: attachment ? [...c.attachments, attachment] : c.attachments },
      entries: e.confirmedByUser ? [audited(c, "event.confirmed", e, attachment)] : [],
    }),
    updateEvent: (id, e) => patch(id, (c) => {
      const previous = c.events.find((x) => x.id === e.id);
      if (!previous) return;
      // Supervisor sign-offs are already audited by the platform store.
      const linkConfirmed = e.confirmedByUser && previous.kind === "outgoing_transfer" && e.kind === "return_executed";
      return {
        file: { ...c, events: c.events.map((x) => x.id === e.id ? e : x) },
        entries: linkConfirmed ? [audited(c, "event.linked", e)] : [],
      };
    }),
    removeEvent: (id, eventId) => patch(id, (c) => {
      const previous = c.events.find((e) => e.id === eventId);
      if (!previous) return;
      return {
        file: { ...c, events: c.events.filter((e) => e.id !== eventId) },
        entries: previous.confirmedByUser ? [audited(c, "event.removed", previous)] : [],
      };
    }),
    resetDemo: () => set({
      cases: seed(), activeCaseId: undefined, rightsEnabled: true, dismissedTipDate: undefined,
      relocationStatements: {}, auditByCase: {}, auditPending: [],
    }),
  };
}, { name: "insaf-store-v1" }));
