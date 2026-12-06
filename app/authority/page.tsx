"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow } from "@/lib/session";
import { OFFICES, PLANS } from "@/lib/data/seed";
import { trainingYear, yearOneCoverage, ESCALATION_LABEL, REFERRAL_MONTHS, RISK_INSPECT_AT, SESSION_CHECK_LABEL, escalation, riskScore } from "@/lib/domain/rules";
import type { SessionCheck } from "@/lib/domain/types";
import { Chip, Explain, Section, Stat } from "@/components/ui";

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
      <p className="text-ink-2">الإدارة العامة لشؤون المتدربين</p>
      <h1 className="text-[24px] font-bold sm:text-[28px]">نظرة عامة على التدريب</h1>
      <p className="mt-1 max-w-2xl text-ink-2">ما يحتاج قرارًا منك اليوم أولًا، ثم صورة التدريب كاملة.</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="متدربون في التدريب" value={training.length} source="المصدر: ناجز (التسجيل) و بُنيان" />
        <Stat label="مكاتب تدريب" value={OFFICES.length} source="المصدر: وزارة العدل" />
        <Stat label="حالات تحتاج متابعة" value={attention.length} tone={attention.length ? "warn" : undefined} source={`قاعدة التصعيد: ${REFERRAL_MONTHS} أشهر`} />
        <Stat label="زيارات ميدانية مجدولة" value={scheduled} source="المصدر: إدارة الرقابة الميدانية" />
      </div>

      {uncovered.length > 0 && (
        <div className="card mt-6 flex flex-wrap items-center justify-between gap-3 overflow-hidden p-4">
          <p><span className="block font-bold"><span className="num">{uncovered.length}</span> أنواع قضايا دون تغطية لمتدربي السنة الأولى</span><span className="text-[14px] text-ink-2">مكاتب لا تتعامل معها. أسند تدريبًا تكميليًا لدى مكتب في المدينة نفسها.</span></p>
          <Link href="/authority/coverage" className="btn btn-primary">التأسيس الشامل <ArrowLeft size={18} aria-hidden="true" /></Link>
        </div>
      )}

      <Section title="تحتاج متابعة" action={<Link href="/authority/escalations" className="btn btn-quiet">افتح التصعيد <ArrowLeft size={16} aria-hidden="true" /></Link>} hint={`عند تأخر التقرير يُطلب تبرير. بعد ${REFERRAL_MONTHS} أشهر دون تقرير أو تواصل أو تبرير تُحال الحالة للهيئة.`}>
        <ul className="card divide-y divide-line">
          {attention.map(({ t, e }) => {
            const office = OFFICES.find((o) => o.id === t.officeId);
            return (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <span>
                  <span className="block font-semibold">{t.name}</span>
                  <span className="text-[13px] text-ink-3">{office?.name} · {e.silentMonths > 2 ? `${e.silentMonths} أشهر دون تقرير` : e.silentMonths === 2 ? "شهران دون تقرير" : e.silentMonths === 1 ? "شهر واحد دون تقرير" : ""}</span>
                </span>
                <Chip tone={e.stage === "referred" ? "risk" : "warn"}>{ESCALATION_LABEL[e.stage]}</Chip>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section title="التحقق من الجلسات" action={<Link href="/authority/reports" className="btn btn-quiet">قائمة التحقق <ArrowLeft size={16} aria-hidden="true" /></Link>} hint="مطابقة الجلسات المذكورة في التقارير مع سجلات ناجز المتاحة.">
        <div className="card p-5">
          <div className="flex h-3 overflow-hidden rounded-full" role="img" aria-label={mix.map((m) => `${SESSION_CHECK_LABEL[m.c]} ${m.n}`).join("، ")}>
            {mix.map((m) => <span key={m.c} className={CHECK_COLOR[m.c]} style={{ width: `${(m.n / Math.max(1, sessions.length)) * 100}%` }} />)}
          </div>
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[14px]">
            {mix.map((m) => (
              <li key={m.c} className="flex items-center gap-2"><span className={`size-2.5 rounded-[2px] ${CHECK_COLOR[m.c]}`} aria-hidden="true" />{SESSION_CHECK_LABEL[m.c]} <b className="num">{m.n}</b></li>
            ))}
          </ul>
          <div className="mt-3"><Explain term="بيانات التحقق غير متاحة">لا يوجد سجل كافٍ لتأكيد الحضور، كأن يحضر المتدرب بصفة مستمع دون تسجيل باسمه. لا يعني ذلك رفض الجلسة، بل يُطلب توضيح أو إثبات إضافي.</Explain></div>
        </div>
      </Section>

      <Section title="أولوية الزيارات الميدانية" hint={`درجة المخاطر توصية فقط. تُقترح زيارة عند ${RISK_INSPECT_AT} فأكثر، والقرار لمختص الهيئة بعد الزيارة.`}>
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[560px] text-start text-[14px]">
            <thead className="border-b border-line bg-bg text-ink-2">
              <tr><th className="p-3 text-start font-semibold">المكتب</th><th className="p-3 text-start font-semibold">المدينة</th><th className="p-3 text-start font-semibold">درجة المخاطر</th><th className="p-3 text-start font-semibold">الأسباب</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {risk.map(({ office, score, factors }) => (
                <tr key={office.id}>
                  <td className="p-3 font-semibold">{office.name}</td>
                  <td className="p-3">{office.city}</td>
                  <td className="p-3"><Chip tone={score >= RISK_INSPECT_AT ? "risk" : score >= 30 ? "warn" : "ok"}><span className="num">{score}</span></Chip></td>
                  <td className="p-3 text-ink-2">{factors.length ? factors.map((f) => f.label).join("، ") : "لا مؤشرات"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
