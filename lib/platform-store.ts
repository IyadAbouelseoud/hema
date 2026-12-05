"use client";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type {
  Attachment, AuditEntry, CaseFile, Complaint, ComplaintStatus, DecisionOutcome, Inspection, Office, OfficeDecision, OfficeStatus,
  ReviewNote, Role, RouteId, SupportTicket, TicketStatus, TriageResult, Zone,
} from "@/lib/types";
import { appendEntry } from "@/lib/crypto/chain";
import { COMPLAINTS, NETWORK_CASES, OFFICES, TICKETS } from "@/lib/fixtures/network";
import { RULES, triageComplaint } from "@/lib/engine";

// Owner: M5-console. Regulator-side client store (blueprint-v2 §5–§8). No server, no real auth.
// Due-process rules are enforced HERE, not only in the UI (prompts/M5-console.md <hard_rules>):
//   - only decide() changes Office.status;
//   - any decision other than "keep" needs a notice + the office reply (or an expired reply window);
//   - suspend/remove need an inspection rated "serious" or a substantiated complaint;
//   - rejection = propose_reject by one admin + confirm_reject by a DIFFERENT admin; the AI never rejects;
//   - every state change is appended to the hash chain (lib/crypto/chain.ts).

// ---- Non-frozen helper types (local to the console) ----
export type Result = { ok: true; id?: string } | { ok: false; errorAr: string };
export type ReviewAction = ReviewNote["action"];

/** «حق الرد»: the draft zone and its reasons, shown to the office before any decision. */
export interface OfficeNotice {
  id: string; officeId: string; zone: Zone; score: number; reasonsAr: string[];
  proposedOutcome: DecisionOutcome; issuedAt: string; issuedBy: string; replyDueAt: string;
  replyAr?: string; repliedAt?: string;
}
export interface RelocationChoice { caseId: string; fromOfficeId: string; toOfficeId: string; at: string; }
export interface AiSummary { summaryAr: string; missingAr: string[]; toneFlag: "calm" | "distressed" | "angry"; mode: "gemini" | "rules"; at: string; }

export const DEMO_ADMINS = ["المراجِع أ (افتراضي)", "المراجِع ب (افتراضي)"] as const;
export const ACTOR_BY_ROLE: Record<Role, string> = {
  trainee: "متدرب (افتراضي)", supervisor: "المحامي المشرف (افتراضي)", inspector: "المفتش الميداني (افتراضي)", admin: DEMO_ADMINS[0],
};
export const INSPECTION_CHECKLIST = [
  "خطة التدريب معلنة ويُعمل بها",
  "المحامي المشرف حاضر ويتابع المتدربين",
  "سجلات الحضور تطابق ما في المنصة",
  "أُجريت مقابلة المتدرب على انفراد",
  "سجلات صرف الأجر متاحة للاطلاع",
];
export const STATUS_BY_OUTCOME: Record<DecisionOutcome, OfficeStatus> = {
  keep: "active", improvement_plan: "improvement_plan", suspend_training: "training_suspended", remove_and_refer: "removed",
};
export const MIN_RATIONALE = 20;

const DAY = 86_400_000;
const addDays = (iso: string, d: number) => new Date(new Date(iso).getTime() + d * DAY).toISOString();
/** Anchor of the fixtures' story (5 Dec 2026, 10:00 Riyadh). Seed times are shifted so their age relative to "now" stays the same. */
export const FIXTURE_ANCHOR = "2026-12-05T07:00:00.000Z";
const caseById = (id?: string) => NETWORK_CASES.find((c) => c.id === id);

export interface PlatformData {
  role: Role; actor: string;
  offices: Office[]; complaints: Complaint[]; aiSummaries: Record<string, AiSummary>;
  inspections: Inspection[]; notices: OfficeNotice[]; decisions: OfficeDecision[];
  tickets: SupportTicket[]; relocations: RelocationChoice[]; openedIdentities: string[];
  audit: AuditEntry[]; auditPayloads: unknown[];
}

/** Seed state. Pure: pass `now` to rebase fixture times (tests pass a fixed date). */
export function seedPlatform(now: Date = new Date()): PlatformData {
  const shift = now.getTime() - new Date(FIXTURE_ANCHOR).getTime();
  const rebase = (iso: string) => new Date(new Date(iso).getTime() + shift).toISOString();
  const complaints = structuredClone(COMPLAINTS).map((k) => {
    const createdAt = rebase(k.createdAt);
    const triage = triageComplaint(k, caseById(k.caseId), now);
    return { ...k, createdAt, triage, slaDueAt: k.slaDueAt ? rebase(k.slaDueAt) : addDays(createdAt, RULES.FIRST_REVIEW_SLA_DAYS) };
  });
  const tickets = structuredClone(TICKETS).map((t) => ({ ...t, slaDueAt: rebase(t.slaDueAt), messages: t.messages.map((m) => ({ ...m, at: rebase(m.at) })) }));
  return {
    role: "admin", actor: DEMO_ADMINS[0],
    offices: structuredClone(OFFICES), complaints, aiSummaries: {}, inspections: [], notices: [], decisions: [],
    tickets, relocations: [], openedIdentities: [], audit: [], auditPayloads: [],
  };
}

/** Red-level outcomes need human-verified evidence (blueprint-v2 §5.2). */
export function hasVerifiedEvidence(d: Pick<PlatformData, "inspections" | "complaints">, officeId: string): boolean {
  return latestInspection(d, officeId)?.outcome === "serious"
    || d.complaints.some((k) => k.officeId === officeId && (k.status === "inspection" || k.status === "decided"));
}
export const latestInspection = (d: Pick<PlatformData, "inspections">, officeId: string) =>
  d.inspections.filter((i) => i.officeId === officeId && i.outcome).sort((a, b) => (b.visitedAt ?? "").localeCompare(a.visitedAt ?? ""))[0];
export const latestNotice = (d: Pick<PlatformData, "notices">, officeId: string) =>
  d.notices.filter((n) => n.officeId === officeId).sort((a, b) => b.issuedAt.localeCompare(a.issuedAt))[0];

/** The last propose_reject note, if the complaint is waiting for a second admin. */
export const pendingRejectBy = (k: Complaint) =>
  k.status === "second_review" ? [...k.reviews].reverse().find((r) => r.action === "propose_reject")?.by : undefined;

/** Merge M1's live cases over the fixture network (same id wins). Read-only. */
export function mergeCases(live: Record<string, CaseFile>): CaseFile[] {
  const out = new Map(NETWORK_CASES.map((c) => [c.id, c]));
  for (const c of Object.values(live)) out.set(c.id, c);
  return [...out.values()];
}

interface Actions {
  setRole: (r: Role) => void;
  setActor: (alias: string) => void;
  submitComplaint: (k: Omit<Complaint, "id" | "createdAt" | "status" | "reviews" | "slaDueAt" | "triage"> & { id?: string }, triage?: TriageResult) => Result;
  reviewComplaint: (id: string, action: ReviewAction, noteAr: string) => Result;
  saveAiSummary: (id: string, ai: Omit<AiSummary, "at">) => void;
  openIdentity: (complaintId: string, reasonAr: string) => Result;
  assignInspection: (x: { officeId: string; complaintIds: string[]; inspectorAlias: string; scheduledFor: string }) => Result;
  saveInspection: (id: string, x: Pick<Inspection, "checklist" | "attachments" | "outcome" | "recommendation" | "reportAr">) => Result;
  issueNotice: (x: Omit<OfficeNotice, "id" | "issuedAt" | "issuedBy" | "replyDueAt" | "replyAr" | "repliedAt">) => Result;
  recordOfficeReply: (noticeId: string, replyAr: string) => Result;
  decide: (x: { officeId: string; outcome: DecisionOutcome; rationaleAr: string; referralRouteIds: RouteId[] }) => Result;
  openTicket: (x: Pick<SupportTicket, "fromAlias" | "role" | "subjectAr" | "priority" | "linkedComplaintId"> & { textAr: string }) => Result;
  replyTicket: (id: string, textAr: string, meta?: { fromAiDraft?: boolean; edited?: boolean; macroId?: string }) => Result;
  setTicketStatus: (id: string, status: TicketStatus) => Result;
  chooseRelocation: (x: { caseId: string; fromOfficeId: string; toOfficeId: string; traineeAlias?: string }) => Result;
  logSupervisorSignoff: (x: { caseId: string; eventId: string; status: "approved" | "returned"; commentAr?: string }) => void;
  resetPlatformDemo: () => void;
  /** Writes the first chain entry (seed snapshot) if the log is empty. Called once after hydration. */
  ensureGenesis: () => void;
  /** Resolves when every queued audit append has been written. */
  flushAudit: () => Promise<void>;
}

export type PlatformState = PlatformData & Actions;

const ok = (id?: string): Result => ({ ok: true, id });
const fail = (errorAr: string): Result => ({ ok: false, errorAr });
const nowIso = () => new Date().toISOString();
const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const usePlatformStore = create<PlatformState>()(persist((set, get) => {
  // One queue for every append: appendEntry is async, and two quick clicks must not fork the chain.
  let queue: Promise<void> = Promise.resolve();
  let genesisQueued = false;
  const log = (action: string, refId: string, payload: unknown, who?: { actor: string; role: Role }) => {
    const { actor, role } = who ?? get();
    const at = nowIso();
    queue = queue.then(async () => {
      const audit = await appendEntry(get().audit, { at, actor, role, action, refId, payload });
      set({ audit, auditPayloads: [...get().auditPayloads, payload] });
    }).catch((e) => console.error("[audit] append failed", e));
  };
  const patchComplaint = (id: string, f: (k: Complaint) => Complaint) => set({ complaints: get().complaints.map((k) => (k.id === id ? f(k) : k)) });

  return {
    ...seedPlatform(),

    setRole: (role) => { set({ role, actor: role === "admin" ? DEMO_ADMINS[0] : ACTOR_BY_ROLE[role] }); log("role.switch", role, { role }); },
    setActor: (actor) => { set({ actor }); log("actor.switch", "actor", { actor }); },

    submitComplaint: (x, triage) => {
      if (!x.narrativeAr.trim()) return fail("اكتب وصفًا قصيرًا لما حدث قبل الإرسال.");
      const at = nowIso();
      const k: Complaint = { ...x, id: x.id ?? uid("k"), createdAt: at, status: "screened", reviews: [], triage, slaDueAt: addDays(at, RULES.FIRST_REVIEW_SLA_DAYS) };
      if (get().complaints.some((c) => c.id === k.id)) return fail("هذه الشكوى مسجّلة مسبقًا.");
      set({ complaints: [k, ...get().complaints] });
      log("complaint.submitted", k.id, { officeId: k.officeId, category: k.category, eventIds: k.eventIds, completeness: triage?.completeness ?? null }, { actor: k.traineeAlias, role: "trainee" });
      return ok(k.id);
    },

    reviewComplaint: (id, action, noteAr) => {
      const { complaints, actor, role } = get();
      const k = complaints.find((c) => c.id === id);
      if (!k) return fail("الشكوى غير موجودة.");
      if (role !== "admin") return fail("مراجعة الشكاوى من صلاحية إدارة المنصة.");
      const note = noteAr.trim();
      if (k.status === "closed" || (k.status === "decided" && action !== "close")) return fail("الشكوى مغلقة أو صدر فيها قرار.");
      let status: ComplaintStatus = k.status;
      switch (action) {
        case "forward": status = "in_review"; break; // from second_review: the second admin declines the proposed rejection
        case "request_info": status = "needs_info"; break;
        case "propose_reject":
          if (k.status === "second_review") return fail("يوجد مقترح رفض بانتظار مراجِع ثانٍ.");
          status = "second_review"; break;
        case "confirm_reject": {
          const by = pendingRejectBy(k);
          if (!by) return fail("لا يوجد مقترح رفض بانتظار مراجعة ثانية.");
          if (by === actor) return fail("الرفض يحتاج مراجِعًا ثانيًا مختلفًا عمّن اقترحه. بدّل المراجِع.");
          status = "closed"; break;
        }
        case "escalate_inspection": status = "inspection"; break;
        case "close": // closing without a decision would be a one-person rejection
          if (k.status !== "decided") return fail("لا تُغلق شكوى قبل قرار. الرفض يمر بمراجِعَين مختلفَين.");
          status = "closed"; break;
      }
      if (action !== "forward" && note.length < 5) return fail("اكتب ملاحظة مكتوبة توضّح السبب.");
      const review: ReviewNote = { by: actor, role, at: nowIso(), action, noteAr: note || "قُبلت للمراجعة البشرية" };
      patchComplaint(id, (c) => ({ ...c, status, reviews: [...c.reviews, review] }));
      log(`complaint.${action}`, id, { from: k.status, to: status, noteAr: review.noteAr });
      return ok(id);
    },

    saveAiSummary: (id, ai) => {
      set({ aiSummaries: { ...get().aiSummaries, [id]: { ...ai, at: nowIso() } } });
      log("complaint.ai_summary", id, { mode: ai.mode, toneFlag: ai.toneFlag });
    },

    openIdentity: (complaintId, reasonAr) => {
      if (reasonAr.trim().length < 5) return fail("اكتب سبب فتح الاسم؛ يُسجَّل في السلسلة.");
      if (get().openedIdentities.includes(complaintId)) return ok(complaintId);
      set({ openedIdentities: [...get().openedIdentities, complaintId] });
      log("identity.opened", complaintId, { reasonAr: reasonAr.trim() });
      return ok(complaintId);
    },

    assignInspection: ({ officeId, complaintIds, inspectorAlias, scheduledFor }) => {
      if (!get().offices.some((o) => o.id === officeId)) return fail("المكتب غير موجود.");
      if (!inspectorAlias.trim()) return fail("اختر المفتش.");
      const open = get().inspections.find((i) => i.officeId === officeId && !i.outcome);
      if (open) return { ok: true, id: open.id };
      const ins: Inspection = { id: uid("ins"), officeId, complaintIds, inspectorAlias, scheduledFor,
        checklist: INSPECTION_CHECKLIST.map((itemAr) => ({ itemAr, ok: null })), attachments: [] };
      set({ inspections: [...get().inspections, ins] });
      log("inspection.assigned", ins.id, { officeId, complaintIds, inspectorAlias, scheduledFor });
      return ok(ins.id);
    },

    saveInspection: (id, x) => {
      const ins = get().inspections.find((i) => i.id === id);
      if (!ins) return fail("الزيارة غير موجودة.");
      if (!x.outcome) return fail("اختر نتيجة الزيارة.");
      if (!x.reportAr?.trim()) return fail("اكتب ملخص الزيارة بالوقائع التي شاهدتها.");
      if (x.checklist.some((c) => c.ok === null)) return fail("أجب عن كل بنود القائمة (نعم أو لا).");
      const saved: Inspection = { ...ins, ...x, attachments: x.attachments.map((a): Attachment => ({ id: a.id, name: a.name, mime: a.mime, sha256: a.sha256 })), visitedAt: nowIso() };
      set({ inspections: get().inspections.map((i) => (i.id === id ? saved : i)) });
      log("inspection.saved", id, { officeId: ins.officeId, outcome: x.outcome, recommendation: x.recommendation ?? null,
        checklist: x.checklist.map((c) => c.ok), attachments: saved.attachments.map((a) => a.sha256) });
      return ok(id);
    },

    issueNotice: (x) => {
      const at = nowIso();
      const n: OfficeNotice = { ...x, id: uid("ntc"), issuedAt: at, issuedBy: get().actor, replyDueAt: addDays(at, RULES.OFFICE_REPLY_DAYS) };
      set({ notices: [...get().notices, n] });
      log("notice.issued", n.id, { officeId: n.officeId, zone: n.zone, score: n.score, proposedOutcome: n.proposedOutcome, reasonsAr: n.reasonsAr });
      return ok(n.id);
    },

    recordOfficeReply: (noticeId, replyAr) => {
      const n = get().notices.find((x) => x.id === noticeId);
      if (!n) return fail("لا يوجد إشعار مسودة لهذا المكتب.");
      if (!replyAr.trim()) return fail("اكتب نص رد المكتب.");
      set({ notices: get().notices.map((x) => (x.id === noticeId ? { ...x, replyAr: replyAr.trim(), repliedAt: nowIso() } : x)) });
      log("notice.office_reply", noticeId, { officeId: n.officeId, replyAr: replyAr.trim() });
      return ok(noticeId);
    },

    decide: ({ officeId, outcome, rationaleAr, referralRouteIds }) => {
      const d = get();
      if (d.role !== "admin") return fail("القرار من صلاحية إدارة المنصة.");
      if (!d.offices.some((o) => o.id === officeId)) return fail("المكتب غير موجود.");
      if (rationaleAr.trim().length < MIN_RATIONALE) return fail("اكتب أسباب القرار بالوقائع (سطر واحد على الأقل).");
      const notice = latestNotice(d, officeId);
      if (outcome !== "keep") {
        if (!notice) return fail("أصدر إشعار «حق الرد» للمكتب أولًا.");
        const windowOver = new Date(notice.replyDueAt).getTime() <= Date.now();
        if (!notice.replyAr && !windowOver) return fail("بانتظار رد المكتب أو انتهاء مهلة الرد (15 يومًا).");
      }
      if ((outcome === "suspend_training" || outcome === "remove_and_refer") && !hasVerifiedEvidence(d, officeId))
        return fail("هذا القرار يحتاج زيارة ميدانية بنتيجة «جسيمة» أو شكوى ثبتت بعد مراجعة بشرية.");
      const at = nowIso();
      const dec: OfficeDecision = { id: uid("dec"), officeId, outcome, decidedBy: d.actor, decidedAt: at, rationaleAr: rationaleAr.trim(),
        referralRouteIds, officeReplyAr: notice?.replyAr, appealDeadline: addDays(at, RULES.APPEAL_DAYS) };
      set({
        decisions: [...d.decisions, dec],
        offices: d.offices.map((o) => (o.id === officeId ? { ...o, status: STATUS_BY_OUTCOME[outcome] } : o)),
        complaints: d.complaints.map((k) => (k.officeId === officeId && ["in_review", "office_reply", "inspection"].includes(k.status) ? { ...k, status: "decided" } : k)),
      });
      log("decision.made", dec.id, { officeId, outcome, rationaleAr: dec.rationaleAr, referralRouteIds, noticeId: notice?.id ?? null, appealDeadline: dec.appealDeadline });
      return ok(dec.id);
    },

    openTicket: ({ textAr, ...x }) => {
      if (!textAr.trim()) return fail("اكتب سؤالك.");
      const at = nowIso();
      const hours = x.priority === "urgent" ? 4 : x.priority === "high" ? 24 : 72;
      const t: SupportTicket = { ...x, id: uid("t"), status: "open", slaDueAt: new Date(Date.now() + hours * 3_600_000).toISOString(),
        messages: [{ by: x.fromAlias, role: x.role, at, textAr: textAr.trim() }] };
      set({ tickets: [t, ...get().tickets] });
      log("ticket.opened", t.id, { priority: t.priority, linkedComplaintId: t.linkedComplaintId ?? null });
      return ok(t.id);
    },

    replyTicket: (id, textAr, meta = {}) => {
      const { tickets, actor, role } = get();
      const t = tickets.find((x) => x.id === id);
      if (!t) return fail("الطلب غير موجود.");
      if (!textAr.trim()) return fail("اكتب الرد قبل الإرسال.");
      const msg = { by: actor, role, at: nowIso(), textAr: textAr.trim() };
      set({ tickets: tickets.map((x) => (x.id === id ? { ...x, messages: [...x.messages, msg], status: x.status === "resolved" ? "open" : "pending_user" } : x)) });
      log("ticket.reply", id, { fromAiDraft: !!meta.fromAiDraft, edited: !!meta.edited, macroId: meta.macroId ?? null });
      return ok(id);
    },

    setTicketStatus: (id, status) => {
      if (!get().tickets.some((x) => x.id === id)) return fail("الطلب غير موجود.");
      set({ tickets: get().tickets.map((x) => (x.id === id ? { ...x, status } : x)) });
      log(`ticket.${status}`, id, { status });
      return ok(id);
    },

    chooseRelocation: ({ caseId, fromOfficeId, toOfficeId, traineeAlias }) => {
      const d = get();
      const from = d.offices.find((o) => o.id === fromOfficeId);
      const to = d.offices.find((o) => o.id === toOfficeId);
      if (!from || !to) return fail("المكتب غير موجود.");
      if (from.status !== "removed" && from.status !== "training_suspended") return fail("الانتقال متاح فقط بعد قرار بشري بإيقاف التدريب أو الإحالة.");
      if (to.status !== "active" || to.capacity - to.currentTrainees <= 0) return fail("لا توجد مقاعد متاحة في هذا المكتب الآن.");
      if (d.relocations.some((r) => r.caseId === caseId)) return fail("اخترت مكتبًا مسبقًا.");
      set({
        relocations: [...d.relocations, { caseId, fromOfficeId, toOfficeId, at: nowIso() }],
        offices: d.offices.map((o) => (o.id === toOfficeId ? { ...o, currentTrainees: o.currentTrainees + 1 } : o)),
      });
      log("relocation.chosen", caseId, { fromOfficeId, toOfficeId }, { actor: traineeAlias ?? ACTOR_BY_ROLE.trainee, role: "trainee" });
      return ok(caseId);
    },

    logSupervisorSignoff: ({ caseId, eventId, status, commentAr }) =>
      log(`report.${status}`, eventId, { caseId, status, commentAr: commentAr ?? null }, { actor: ACTOR_BY_ROLE.supervisor, role: "supervisor" }),

    ensureGenesis: () => {
      if (get().audit.length || genesisQueued) return;
      genesisQueued = true;
      const d = get();
      log("platform.seeded", "seed", { offices: d.offices.map((o) => o.id), complaints: d.complaints.map((k) => k.id), tickets: d.tickets.map((t) => t.id) },
        { actor: "النظام", role: "admin" });
    },

    resetPlatformDemo: () => {
      queue = queue.then(() => { set(seedPlatform()); genesisQueued = false; get().ensureGenesis(); });
    },

    flushAudit: () => queue,
  };
}, {
  name: "insaf-platform-v1",
  version: 1,
  skipHydration: true,
  storage: createJSONStorage(() => localStorage),
  partialize: (s) => {
    const { role, actor, offices, complaints, aiSummaries, inspections, notices, decisions, tickets, relocations, openedIdentities, audit, auditPayloads } = s;
    return { role, actor, offices, complaints, aiSummaries, inspections, notices, decisions, tickets, relocations, openedIdentities, audit, auditPayloads };
  },
}));
