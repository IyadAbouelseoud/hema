"use client";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { CaseFile, ComplaintCategory, ComplaintStatus, DecisionOutcome, FactEvent, OfficeScore, OfficeSignals, Role, TicketStatus } from "@/lib/types";
import { RULES, scoreOffice, signalsFromCases, weeklyHours } from "@/lib/engine";
import { useCaseStore } from "@/lib/store";
import { latestInspection, mergeCases, usePlatformStore } from "@/lib/platform-store";

// Owner: M5-console. Read-side helpers: hydration gate, demo clock, merged cases, derived scores, Arabic labels.

const subscribeHydration = (cb: () => void) => usePlatformStore.persist.onFinishHydration(cb);
const noop = () => () => {};

/** True once the page is on the client and the platform store has read localStorage. Prevents hydration mismatches. */
export function useConsoleReady() {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const hydrated = useSyncExternalStore(subscribeHydration, () => usePlatformStore.persist.hasHydrated(), () => false);
  useEffect(() => { if (!usePlatformStore.persist.hasHydrated()) void usePlatformStore.persist.rehydrate(); }, []);
  useEffect(() => { if (hydrated) usePlatformStore.getState().ensureGenesis(); }, [hydrated]);
  return mounted && hydrated;
}

/** One clock reading per mount; passed to the engine (never Date.now() inside rules). */
export function useNow() {
  const [now] = useState(() => new Date());
  return now;
}

/** Fixture network overlaid by M1's live cases (same id wins). Read-only. */
export function useCases(): CaseFile[] {
  const live = useCaseStore((s) => s.cases);
  return useMemo(() => mergeCases(live), [live]);
}

export function useOfficeScores(now: Date): Map<string, { signals: OfficeSignals; score: OfficeScore }> {
  const cases = useCases();
  const offices = usePlatformStore((s) => s.offices);
  const complaints = usePlatformStore((s) => s.complaints);
  const inspections = usePlatformStore((s) => s.inspections);
  return useMemo(() => new Map(offices.map((o) => {
    const signals = signalsFromCases(o.id, cases, complaints, latestInspection({ inspections }, o.id)?.outcome, now);
    return [o.id, { signals, score: scoreOffice(signals, now) }];
  })), [offices, cases, complaints, inspections, now]);
}

// ---- Integrity alerts (local fallback until M3's integrityAlerts lands; REQUEST in HANDOFF) ----
export interface IntegrityAlert { caseId: string; traineeAlias: string; week: string; hours: number; eventIds: string[]; returnedReports: number; }
export function integrityAlertsFor(cases: CaseFile[]): IntegrityAlert[] {
  return cases.flatMap((c) => {
    const ev = c.events.filter((e) => e.confirmedByUser);
    const returned = ev.filter((e) => e.kind === "daily_report" && e.report?.signoff.status === "returned").length;
    return weeklyHours(ev).filter((w) => w.complete && w.hours < RULES.WEEKLY_HOURS_MIN)
      .map((w) => ({ caseId: c.id, traineeAlias: c.traineeAlias, week: w.week, hours: w.hours, eventIds: w.eventIds, returnedReports: returned }));
  });
}

export const pendingReports = (cases: CaseFile[]) => cases.flatMap((c) => c.events
  .filter((e): e is FactEvent & { report: NonNullable<FactEvent["report"]> } => e.kind === "daily_report" && !!e.report && e.confirmedByUser && e.report.signoff.status === "pending")
  .map((e) => ({ c, e, hours: hoursOn(c, e.date) })))
  .sort((a, b) => a.e.date.localeCompare(b.e.date));

/** Hours of the attendance day matching a report (reports don't always carry hours). */
function hoursOn(c: CaseFile, date: string) {
  const att = c.events.find((e) => e.kind === "attendance" && e.date === date && e.attendance?.checkOut);
  if (!att?.attendance?.checkOut) return undefined;
  return Math.round((new Date(att.attendance.checkOut).getTime() - new Date(att.attendance.checkIn).getTime()) / 360_000) / 10;
}

// ---- Arabic labels ----
export const CATEGORY_AR: Record<ComplaintCategory, string> = {
  wage_return: "إرجاع جزء من الأجر", wage_unpaid_late: "تأخر الأجر أو نقصه", hours: "ساعات العمل", supervision: "الإشراف وخطة التدريب",
  registration: "القيد والتسجيل", conduct: "سلوك في بيئة التدريب", other: "أخرى",
};
export const STATUS_AR: Record<ComplaintStatus, string> = {
  draft: "مسودة", needs_info: "بانتظار معلومات من المتدرب", screened: "فُرزت آليًا — بانتظار مراجِع", in_review: "قيد المراجعة البشرية",
  second_review: "بانتظار مراجِع ثانٍ", office_reply: "بانتظار رد المكتب", inspection: "أُحيلت لزيارة ميدانية", decided: "صدر قرار", closed: "مغلقة",
};
export const PRIORITY_AR = { urgent: "عاجلة", high: "عالية", normal: "عادية", low: "منخفضة" } as const;
export const PRIORITY_RANK = { urgent: 0, high: 1, normal: 2, low: 3 } as const;
export const OUTCOME_AR: Record<DecisionOutcome, string> = {
  keep: "إبقاء المكتب", improvement_plan: "خطة تحسين بمدة محددة", suspend_training: "إيقاف استقبال المتدربين مؤقتًا", remove_and_refer: "إخراج من قائمة التدريب والإحالة",
};
export const OFFICE_STATUS_AR = {
  active: "نشط", under_review: "تحت المراجعة", improvement_plan: "خطة تحسين", training_suspended: "التدريب موقوف", removed: "أُخرج من القائمة",
} as const;
export const TICKET_STATUS_AR: Record<TicketStatus, string> = { open: "مفتوح", pending_user: "بانتظار المستخدم", escalated: "مصعّد لموظف مختص", resolved: "مُغلق" };
export const ROLE_AR: Record<Role, string> = { trainee: "متدرب", supervisor: "محامٍ مشرف", inspector: "مفتش ميداني", admin: "إدارة المنصة" };
export const INSPECTION_OUTCOME_AR = { satisfactory: "مُرضية", needs_improvement: "تحتاج تحسينًا", serious: "ملاحظات جسيمة" } as const;

const ACTION_AR: Record<string, string> = {
  "platform.seeded": "تهيئة بيانات العرض", "role.switch": "تبديل الدور", "actor.switch": "تبديل المراجِع",
  "complaint.submitted": "تقديم شكوى", "complaint.forward": "قبول للمراجعة البشرية", "complaint.request_info": "طلب معلومات من المتدرب",
  "complaint.propose_reject": "اقتراح رفض (مراجِع أول)", "complaint.confirm_reject": "تأكيد رفض (مراجِع ثانٍ)", "complaint.escalate_inspection": "إحالة لزيارة ميدانية",
  "complaint.close": "إغلاق", "complaint.ai_summary": "حفظ ملخص آلي", "identity.opened": "فتح اسم محجوب",
  "inspection.assigned": "إسناد زيارة ميدانية", "inspection.saved": "حفظ تقرير الزيارة", "notice.issued": "إشعار «حق الرد»",
  "notice.office_reply": "تسجيل رد المكتب", "decision.made": "قرار بشري", "ticket.opened": "فتح طلب دعم", "ticket.reply": "رد على طلب دعم",
  "ticket.escalated": "تصعيد طلب", "ticket.resolved": "إغلاق طلب", "ticket.open": "إعادة فتح طلب", "ticket.pending_user": "بانتظار المستخدم",
  "relocation.chosen": "اختيار مكتب جديد (المتدرب)", "report.approved": "اعتماد تقرير يومي", "report.returned": "إعادة تقرير مع ملاحظة",
};
export const actionAr = (a: string) => ACTION_AR[a] ?? a;

const DAY = 86_400_000;
/** Whole days from now to `iso` (negative = overdue). */
export const daysUntil = (iso: string, now: Date) => Math.ceil((new Date(iso).getTime() - now.getTime()) / DAY);
export const daysSince = (iso: string, now: Date) => Math.floor((now.getTime() - new Date(iso).getTime()) / DAY);

const dt = new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-gregory", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" });
const d = new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-gregory", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Riyadh" });
export const fmtDateTime = (iso: string) => dt.format(new Date(iso));
export const fmtDate = (iso: string) => d.format(new Date(iso.length === 10 ? `${iso}T12:00:00+03:00` : iso));
export const shortHash = (h: string) => `${h.slice(0, 8)}…${h.slice(-4)}`;
