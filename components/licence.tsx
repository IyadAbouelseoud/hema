"use client";
// The licence dossier: every requirement with the evidence its source returned. Same view for the trainee and the authority.
import { useState } from "react";
import { Check, ChevronDown, CircleDashed, Clock, Loader2 } from "lucide-react";
import type { LicenceApplication, LicenceRequirement, MonthlyReport, Placement, Task, Trainee } from "@/lib/domain/types";
import { OFFICES, PLANS, SUPERVISORS, TRACK_MODULES } from "@/lib/data/seed";
import { AREA_LABEL, SOURCE_LABEL, dateLabel, hostName, monthLabel, yearOneCoverage } from "@/lib/domain/rules";
import { qiwa } from "@/lib/integrations";
import { Chip, type Tone } from "@/components/ui";

const TONE: Record<LicenceRequirement["status"], Tone> = { done: "ok", in_progress: "warn", missing: "neutral" };
const WORD: Record<LicenceRequirement["status"], string> = { done: "مكتمل", in_progress: "جارٍ", missing: "لم يكتمل" };

export interface DossierCtx { reports: MonthlyReport[]; tasks: Task[]; placements: Placement[]; app?: LicenceApplication }

/** Facts behind each requirement, as the source returns them. */
export function evidence(r: LicenceRequirement, t: Trainee, c: DossierCtx): [string, string][] {
  const office = OFFICES.find((o) => o.id === t.officeId);
  const sup = SUPERVISORS.find((s) => s.id === t.supervisorId);
  const mine = c.reports.filter((x) => x.traineeId === t.id);
  const plan = PLANS.find((p) => p.id === t.planId);
  switch (r.key) {
    case "najiz_registration": return t.najizRegisteredAt ? [["تاريخ التسجيل", dateLabel(t.najizRegisteredAt)], ["المشرف", sup?.name ?? ""], ["المكتب", office?.name ?? ""], ["مدة الخبرة للمشرف", `${sup?.yearsPractice} سنة`]] : [];
    case "contract": return qiwa.contractActive(t) ? [["رقم العقد", qiwa.contractRef(t)], ["صاحب العمل", office?.name ?? ""], ["بداية العقد", dateLabel(t.startDate!)], ["الحالة", "ساري"]] : [];
    case "gosi": return r.status === "done" ? [["المنشأة", office?.name ?? ""], ["الاشتراك منذ", monthLabel(t.startDate!.slice(0, 7))], ["الحالة", "نشط"]] : [];
    case "plan": return plan ? [["الخطة", plan.title], ["اعتمدتها", plan.approvedBy ?? ""], ["تاريخ الاعتماد", plan.approvedAt ? dateLabel(plan.approvedAt) : ""]] : [];
    case "experience": return t.startDate ? [["بداية التدريب", dateLabel(t.startDate)], ["المدة المحتسبة", r.detail]] : [];
    case "coverage": {
      if (!plan || !office) return [];
      return yearOneCoverage(t, plan, office, c.placements).map(({ item, by, placement }) => [AREA_LABEL[item.caseType!], by === "office" ? `لدى ${office.name}` : placement ? `تكميلي لدى ${hostName(placement, OFFICES)}` : "غير مغطّى"]);
    }
    case "reports": {
      const approved = mine.filter((x) => x.status === "approved");
      const sessions = approved.flatMap((x) => x.sessions);
      return approved.length ? [["التقارير المعتمدة", r.detail], ["أول تقرير", monthLabel(approved.map((x) => x.month).sort()[0])], ["جلسات مؤكدة من ناجز", `${sessions.filter((s) => s.check === "confirmed").length}`], ["مهام معتمدة", `${c.tasks.filter((k) => k.traineeId === t.id && k.status === "approved").length}`]] : [];
    }
    case "theoretical": {
      const mods = TRACK_MODULES.filter((m) => m.track === t.theoretical.track);
      return t.theoretical.track === "none" ? [] : [["البرنامج", SOURCE_LABEL[t.theoretical.track]], ["الوحدات المكتملة", `${t.theoretical.doneModules?.length ?? 0} من ${mods.length}`], ...(t.theoretical.progressPct >= 100 ? [["رقم الشهادة", `CERT-${t.theoretical.track.toUpperCase()}-${t.id.toUpperCase()}-2026`] as [string, string]] : [])];
    }
    case "criminal_record": return c.app?.criminalRecordRef ? [["رقم الشهادة", c.app.criminalRecordRef], ["الجهة", "وزارة العدل"], ["الحالة", "سارية"]] : [];
    default: return [];
  }
}

export function Dossier({ rows, t, ctx, checking, checked, actions }: {
  rows: LicenceRequirement[]; t: Trainee; ctx: DossierCtx; checking?: number; checked?: Record<string, number>;
  actions?: Partial<Record<string, React.ReactNode>>;
}) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <ol className="card divide-y divide-line-soft overflow-hidden">
      {rows.map((r, i) => {
        const ev = evidence(r, t, ctx);
        const isOpen = open === r.key;
        const busy = checking === i;
        const ms = checked?.[r.key];
        return (
          <li key={r.key} className={busy ? "bg-info-wash/50" : ""}>
            <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : r.key)} className="flex w-full items-center gap-3 px-4 py-3 text-start hover:bg-bg">
              <span className={`grid size-9 shrink-0 place-items-center rounded-full transition-colors ${busy ? "bg-info text-white" : r.status === "done" ? "bg-primary text-white" : r.status === "in_progress" ? "bg-warn-wash text-warn" : "border-2 border-dashed border-ink-3/50 text-ink-3"}`} aria-hidden="true">
                {busy ? <Loader2 size={17} className="spin" /> : r.status === "done" ? <Check size={17} /> : r.status === "in_progress" ? <Clock size={17} /> : <CircleDashed size={17} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{r.title}</span>
                <span className="block text-[12.5px] text-ink-3">{r.detail}</span>
              </span>
              <span className="hidden shrink-0 rounded-full bg-bg px-2.5 py-0.5 text-[12px] font-semibold text-ink-2 sm:inline">{SOURCE_LABEL[r.source]}</span>
              {ms !== undefined && !busy && <span className="num hidden shrink-0 text-[11.5px] text-ok md:inline" dir="ltr">{ms} ms</span>}
              <Chip tone={TONE[r.status]}>{WORD[r.status]}</Chip>
              <ChevronDown size={16} className={`shrink-0 text-ink-3 transition-transform ${isOpen ? "rotate-180" : ""}`} aria-hidden="true" />
            </button>
            {isOpen && (
              <div className="rise border-t border-line-soft bg-bg/60 px-4 py-3 ps-16">
                {ev.length ? (
                  <dl className="grid gap-x-6 gap-y-2 text-[13px] sm:grid-cols-2">
                    {ev.map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-b border-dashed border-line pb-1.5"><dt className="text-ink-3">{k}</dt><dd className="text-end font-semibold">{v}</dd></div>)}
                  </dl>
                ) : <p className="text-[13px] text-ink-2">لا بيانات من {SOURCE_LABEL[r.source]} بعد.</p>}
                <p className="mt-2 text-[11.5px] text-ink-3">المصدر: {SOURCE_LABEL[r.source]}</p>
                {actions?.[r.key] && <div className="mt-3">{actions[r.key]}</div>}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Lines shown while the platform queries each source. */
export const CALLS: Record<string, string> = {
  najiz_registration: "ناجز · قيد المتدرب لدى المشرف",
  contract: "قوى · عقد العمل الموثّق",
  gosi: "التأمينات · حالة الاشتراك",
  plan: "الهيئة · اعتماد خطة التدريب",
  experience: "ناجز · مدة التدريب المحتسبة",
  coverage: "الهيئة · التأسيس الشامل",
  reports: "مِراس · التقارير الشهرية المعتمدة",
  theoretical: "الهيئة · التدريب النظري",
  criminal_record: "وزارة العدل · شهادة خلو السوابق",
};
