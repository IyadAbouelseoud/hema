"use client";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, Building2, ClipboardCheck, MapPinned, Shuffle, Users } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow } from "@/lib/session";
import { OFFICES, PLANS } from "@/lib/data/seed";
import { trainingYear, yearOneCoverage, ESCALATION_LABEL, REFERRAL_MONTHS, RISK_INSPECT_AT, SESSION_CHECK_LABEL, escalation, riskScore } from "@/lib/domain/rules";
import type { SessionCheck } from "@/lib/domain/types";
import { Chip, Explain, Meter, PageHeader, Section, Stat, NextStep } from "@/components/ui";

const CHECK_COLOR: Record<SessionCheck, string> = { confirmed: "bg-ok", review: "bg-warn", unavailable: "bg-ink-3" };

export default function AuthorityHome() {
  const s = useStore();
  const now = appNow();
  const training = s.trainees.filter((t) => t.stage === "training");
  const esc = training.map((t) => ({ t, e: escalation(t, s.reports, s.justifications, s.contacts, now) }));
  const attention = esc.filter(({ e }) => e.stage !== "on_track").sort((a, b) => b.e.silentMonths - a.e.silentMonths);
  const sessions = s.reports.flatMap((r) => r.sessions).filter((x) => x.check);
  const mix = (["confirmed", "review", "unavailable"] as SessionCheck[]).map((c) => ({ c, n: sessions.filter((x) => x.check === c).length }));
  const uncovered = training.filter((t) => t.planId && t.officeId && trainingYear(t, now) === 1)
    .flatMap((t) => yearOneCoverage(t, PLANS.find((p) => p.id === t.planId)!, OFFICES.find((o) => o.id === t.officeId)!, s.placements).filter((c) => c.by === "none"));
  const scheduled = s.inspections.filter((i) => i.status === "scheduled").length;
  const risk = OFFICES.map((office) => ({ office, ...riskScore({ office, trainees: s.trainees, reports: s.reports, justifications: s.justifications, contacts: s.contacts, inspections: s.inspections, now, plans: PLANS, placements: s.placements }) }))
    .sort((a, b) => b.score - a.score);

  return (
    <div>
      <PageHeader title="لوحة متابعة التدريب" purpose="الإدارة العامة لشؤون المتدربين"
        action={<>
          <Link href="/authority/match" className="btn btn-secondary"><Shuffle size={16} aria-hidden="true" /> دورة المطابقة</Link>
          <Link href="/authority/reports" className="btn btn-primary"><ClipboardCheck size={16} aria-hidden="true" /> قائمة التحقق</Link>
        </>} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Users} label="متدربون في التدريب" value={training.length} source="المصدر: ناجز (التسجيل) و بُنيان" />
        <Stat icon={Building2} label="مكاتب تدريب" value={OFFICES.length} source="المصدر: وزارة العدل" />
        <Stat icon={AlertTriangle} label="تحتاج متابعة" value={attention.length} tone={attention.length ? "warn" : undefined} source={`قاعدة التصعيد: ${REFERRAL_MONTHS} أشهر`} href="/authority/escalations" />
        <Stat icon={MapPinned} label="زيارات مجدولة" value={scheduled} source="المصدر: إدارة الرقابة الميدانية" href="/authority/escalations" />
      </div>

      {uncovered.length > 0 && (
        <NextStep status="التأسيس الشامل" figure={{ value: uncovered.length, label: "دون تغطية" }}
          title="أنواع قضايا دون تغطية لمتدربي السنة الأولى"
          action={<Link href="/authority/coverage" className="btn btn-light">معالجة التغطية <ArrowLeft size={16} aria-hidden="true" /></Link>} />
      )}

      <div className="grid gap-x-6 xl:grid-cols-2">
      <Section title="تحتاج متابعة" count={attention.length} action={<Link href="/authority/escalations" className="btn btn-quiet btn-sm">التصعيد <ArrowLeft size={14} aria-hidden="true" /></Link>} hint={`عند تأخر التقرير يُطلب تبرير. بعد ${REFERRAL_MONTHS} أشهر دون تقرير أو تواصل أو تبرير تُحال الحالة للهيئة.`}>
        <div className="card overflow-x-auto">
          <table className="dtable">
            <thead><tr><th>المتدرب</th><th className="hide-sm">المكتب</th><th>دون تقرير</th><th>المرحلة</th></tr></thead>
            <tbody>
              {attention.map(({ t, e }) => (
                <tr key={t.id}>
                  <td className="font-semibold">{t.name}</td>
                  <td className="hide-sm text-ink-2">{OFFICES.find((o) => o.id === t.officeId)?.name}</td>
                  <td><span className="num font-semibold">{e.silentMonths}</span> <span className="text-[12px] text-ink-3">شهر</span></td>
                  <td><Chip tone={e.stage === "referred" ? "risk" : "warn"}>{ESCALATION_LABEL[e.stage]}</Chip></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="التحقق من الجلسات" action={<Link href="/authority/reports" className="btn btn-quiet btn-sm">التحقق <ArrowLeft size={14} aria-hidden="true" /></Link>} hint="مطابقة الجلسات المذكورة في التقارير مع سجلات ناجز المتاحة.">
        <div className="card p-4">
          <p className="num text-[28px] font-bold leading-none">{sessions.length} <span className="text-[13px] font-semibold text-ink-3">جلسة في التقارير</span></p>
          <div className="mt-3 flex h-3 overflow-hidden rounded-full" role="img" aria-label={mix.map((m) => `${SESSION_CHECK_LABEL[m.c]} ${m.n}`).join("، ")}>
            {mix.map((m) => <span key={m.c} className={`bar-grow ${CHECK_COLOR[m.c]}`} style={{ width: `${(m.n / Math.max(1, sessions.length)) * 100}%` }} />)}
          </div>
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[14px]">
            {mix.map((m) => (
              <li key={m.c} className="flex items-center gap-2"><span className={`size-2.5 rounded-[2px] ${CHECK_COLOR[m.c]}`} aria-hidden="true" />{SESSION_CHECK_LABEL[m.c]} <b className="num">{m.n}</b></li>
            ))}
          </ul>
          <div className="mt-3"><Explain term="بيانات التحقق غير متاحة">لا يوجد سجل كافٍ لتأكيد الحضور، كأن يحضر المتدرب بصفة مستمع دون تسجيل باسمه. لا يعني ذلك رفض الجلسة، بل يُطلب توضيح أو إثبات إضافي.</Explain></div>
        </div>
      </Section>

      </div>

      <Section title="أولوية الزيارات الميدانية" count={risk.filter((r) => r.score >= RISK_INSPECT_AT).length} hint={`درجة المخاطر توصية فقط. تُقترح زيارة عند ${RISK_INSPECT_AT} فأكثر، والقرار لمختص الهيئة بعد الزيارة.`}>
        <div className="card overflow-x-auto">
          <table className="dtable">
            <thead><tr><th>المكتب</th><th className="hide-sm">المدينة</th><th>درجة المخاطر</th><th className="hide-sm">الأسباب</th></tr></thead>
            <tbody>
              {risk.map(({ office, score, factors }) => (
                <tr key={office.id}>
                  <td className="font-semibold">{office.name}</td>
                  <td className="hide-sm">{office.city}</td>
                  <td className="w-40"><span className="flex items-center gap-2"><span className="num w-7 font-bold">{score}</span><span className="flex-1"><Meter pct={score} tone={score >= RISK_INSPECT_AT ? "risk" : score >= 30 ? "warn" : "ok"} /></span></span></td>
                  <td className="hide-sm text-[13px] text-ink-2">{factors.length ? factors.map((f) => f.label).join("، ") : "لا مؤشرات"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
