"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Check, MapPinned, MessagesSquare } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { OFFICES, PLANS, SUPERVISORS } from "@/lib/data/seed";
import { gosi, qiwa } from "@/lib/integrations";
import {
  ESCALATION_LABEL, OUTCOME_LABEL, REFERRAL_MONTHS, RISK_INSPECT_AT, dateLabel, dueMonths, escalation, monthLabel, monthName, riskScore, trainingMonth,
} from "@/lib/domain/rules";
import { useCorrespondence, ThreadView } from "@/components/messages";
import { Avatar, Chip, EmptyState, Meter, PageHeader, Section, STAGE_TONE } from "@/components/ui";

const LADDER = ["late", "justification_requested", "referred"] as const;

export default function CaseFile() {
  const { id } = useParams<{ id: string }>();
  const account = useAccount()!;
  const s = useStore();
  const now = appNow();
  const c = useCorrespondence(account);
  const [flash, setFlash] = useState("");
  const t = s.trainees.find((x) => x.id === id);
  if (!t) return <EmptyState title="لا يوجد ملف بهذا الرقم" body="ارجع إلى قائمة المتابعة واختر متدربًا." action={<Link href="/authority/escalations" className="btn btn-secondary mt-2">المتابعة والتفتيش</Link>} />;

  const office = OFFICES.find((o) => o.id === t.officeId)!;
  const sup = SUPERVISORS.find((x) => x.id === t.supervisorId);
  const e = escalation(t, s.reports, s.justifications, s.contacts, now);
  const months = dueMonths(t, now);
  const mine = s.reports.filter((r) => r.traineeId === t.id && r.status !== "draft");
  const justified = new Set(s.justifications.filter((j) => j.traineeId === t.id).map((j) => j.month));
  const contacted = new Set(s.contacts.filter((x) => x.traineeId === t.id).map((x) => x.at.slice(0, 7)));
  const threads = s.threads.filter((x) => x.traineeId === t.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const open = threads.find((x) => x.kind === "justification" && x.status !== "closed") ?? threads.find((x) => x.kind === "justification");
  const others = threads.filter((x) => x !== open);
  const risk = riskScore({ office, trainees: s.trainees, reports: s.reports, justifications: s.justifications, contacts: s.contacts, inspections: s.inspections, now, plans: PLANS, placements: s.placements });
  const sched = s.inspections.find((i) => i.officeId === office.id && i.status === "scheduled");
  const last = s.inspections.filter((i) => i.officeId === office.id && i.status === "done").sort((a, b) => b.date.localeCompare(a.date))[0];
  const lastSession = mine.flatMap((r) => r.sessions).filter((x) => x.check === "confirmed").sort((a, b) => b.date.localeCompare(a.date))[0];
  const step = LADDER.indexOf(e.stage as (typeof LADDER)[number]);

  return (
    <div>
      <PageHeader title={`ملف متابعة ${t.name}`} purpose={`${office.name} · الشهر ${Math.min(24, trainingMonth(t, now))} من 24`}
        back={{ href: "/authority/escalations", label: "المتابعة والتفتيش" }}
        meta={<><Chip tone={STAGE_TONE[e.stage]}>{ESCALATION_LABEL[e.stage]}</Chip><Chip>{e.silentMonths ? <><span className="num">{e.silentMonths}</span> {e.silentMonths === 1 ? "شهر" : "أشهر"} دون تقرير أو تواصل</> : "يوجد تواصل حديث"}</Chip></>}
        action={!open ? <button type="button" className="btn btn-primary" onClick={() => { c.requestJustification(t.id, e.missing); setFlash(`أُرسل طلب التبرير إلى ${t.name} وإلى ${office.name}.`); }}>اطلب تبريرًا من الطرفين</button> : undefined} />

      {flash && <p role="status" className="mb-4 flex items-center gap-2 rounded-ui bg-ok-wash p-3 font-semibold text-ok"><Check size={18} aria-hidden="true" /> {flash}</p>}

      <section className="card p-4" aria-label="سجل التقارير الشهرية">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-bold">التقارير منذ بداية التدريب</h2>
          <p className="flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-ink-3">
            <span className="flex items-center gap-1"><span className="size-2.5 rounded-[2px] bg-primary" /> وصل</span>
            <span className="flex items-center gap-1"><span className="size-2.5 rounded-[2px] bg-risk" /> لم يصل</span>
            <span className="flex items-center gap-1"><span className="size-2.5 rounded-[2px] bg-warn" /> بتبرير</span>
            <span className="flex items-center gap-1"><span className="size-1.5 rounded-full bg-ink" /> تواصل</span>
          </p>
        </div>
        <ol className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
          {months.map((m) => {
            const sent = mine.some((r) => r.month === m);
            const j = justified.has(m);
            const cls = sent ? "bg-primary text-white" : j ? "bg-warn text-white" : "bg-risk text-white";
            return (
              <li key={m} className={`relative rounded-[6px] px-1 py-2 text-center ${cls}`} title={`${monthLabel(m)}: ${sent ? "وصل التقرير" : j ? "تبرير مقدّم" : "لم يصل التقرير"}`}>
                <span className="block text-[11px] opacity-80">{monthName(m)}</span>
                <span className="num block text-[12.5px] font-bold">{m.slice(2, 4)}</span>
                {contacted.has(m) && <span className="absolute end-1 top-1 size-1.5 rounded-full bg-white" aria-label="تواصل" />}
              </li>
            );
          })}
        </ol>
        <p className="mt-2 text-[12px] text-ink-3">المصدر: مِراس (التقارير والمراسلات).</p>
      </section>

      <ol className="mt-4 grid gap-px overflow-hidden rounded-ui border border-line bg-line sm:grid-cols-3" aria-label="موقع الحالة في قاعدة التصعيد">
        {LADDER.map((k, i) => (
          <li key={k} aria-current={i === step ? "step" : undefined} className={`p-3 ${i === step ? "bg-deep text-white" : i < step ? "bg-surface text-ink-2" : "bg-surface text-ink-3"}`}>
            <p className="flex items-center gap-2 text-[13.5px] font-bold"><span className={`num grid size-6 place-items-center rounded-[3px] text-[12px] ${i <= step ? "bg-brick text-white" : "bg-line-soft"}`}>{i + 1}</span>{ESCALATION_LABEL[k]}</p>
            <p className={`mt-0.5 text-[12px] ${i === step ? "text-white/70" : ""}`}>{i === 0 ? "تذكير آلي للمتدرب والمشرف" : i === 1 ? "شهران: يُطلب تبرير مكتوب" : `${REFERRAL_MONTHS} أشهر: قرار مختص الهيئة`}</p>
          </li>
        ))}
      </ol>

      <div className="mt-2 grid items-start gap-x-6 xl:grid-cols-[1fr_320px]">
        <div>
          <Section title="المراسلات وردود الطرفين" action={open ? <Link href={`/authority/messages?t=${open.id}`} className="btn btn-quiet btn-sm"><MessagesSquare size={14} aria-hidden="true" /> في المراسلات</Link> : undefined}>
            {open ? <div className="card p-4"><p className="mb-3 font-bold">{open.subject}</p><ThreadView account={account} thread={open} embedded /></div>
              : <EmptyState title="لم يُطلب تبرير بعد" body="الطلب يصل إلى المتدرب والمشرف معًا، ويُرد عليه من بوابتيهما. التبرير يوقف التصعيد ولا يحذف السجل." />}
            {others.length > 0 && (
              <ul className="mt-3 flex flex-col gap-2">
                {others.map((th) => <li key={th.id}><Link href={`/authority/messages?t=${th.id}`} className="card card-link flex items-center justify-between gap-2 px-4 py-3 text-[14px]"><span className="font-semibold">{th.subject}</span><span className="text-[12.5px] text-ink-3">{dateLabel(th.createdAt)}</span></Link></li>)}
              </ul>
            )}
          </Section>
        </div>

        <aside>
          <Section title="من السجلات الرسمية">
            <dl className="card divide-y divide-line-soft text-[13.5px]">
              {[
                ["عقد العمل", qiwa.contractActive(t) ? "ساري" : "غير ظاهر", "قوى"],
                ["التأمينات", gosi.active(t) ? "اشتراك نشط" : "لا اشتراك", "التأمينات"],
                ["آخر جلسة مؤكدة", lastSession ? dateLabel(lastSession.date) : "لا يوجد", "ناجز"],
                ["آخر تقرير وصل", mine.length ? monthLabel(mine.map((r) => r.month).sort().at(-1)!) : "لا يوجد", "مِراس"],
              ].map(([k, v, src]) => (
                <div key={k} className="flex items-center justify-between gap-2 px-4 py-2.5"><dt className="text-ink-3">{k}</dt><dd className="text-end"><span className="block font-semibold">{v}</span><span className="text-[11.5px] text-ink-3">{src}</span></dd></div>
              ))}
            </dl>
          </Section>
          <Section title="المكتب">
            <div className="card p-4">
              <p className="flex items-center gap-2 font-bold">{sup && <Avatar name={sup.name} size={28} />}{office.name}</p>
              <p className="mt-0.5 text-[12.5px] text-ink-3">المشرف {sup?.name} · {office.city}</p>
              <p className="mt-3 flex items-baseline justify-between text-[13px]"><span className="text-ink-2">مؤشرات المتابعة</span><span className={`num font-bold ${risk.score >= RISK_INSPECT_AT ? "text-risk" : "text-ink"}`}>{risk.score}</span></p>
              <div className="mt-1"><Meter pct={risk.score} tone={risk.score >= RISK_INSPECT_AT ? "risk" : risk.score >= 30 ? "warn" : "primary"} marker={RISK_INSPECT_AT} markerLabel={`حدّ اقتراح الزيارة: ${RISK_INSPECT_AT}`} /></div>
              <ul className="mt-2 space-y-1 text-[12.5px] text-ink-2">{risk.factors.map((f) => <li key={f.label}>· {f.label}</li>)}</ul>
              <p className="mt-3 border-t border-line-soft pt-2 text-[12.5px] text-ink-3">آخر زيارة: {last ? `${dateLabel(last.date)} · ${OUTCOME_LABEL[last.outcome!]}` : "لم يُزر بعد"}</p>
              {sched && <p className="mt-2"><Chip tone="info"><MapPinned size={14} aria-hidden="true" /> زيارة مجدولة {dateLabel(sched.date)}</Chip></p>}
              <p className="mt-2 text-[11.5px] text-ink-3">الدرجة توصية. نتيجة الزيارة وحدها تغيّر تقييم المكتب.</p>
            </div>
          </Section>
        </aside>
      </div>
    </div>
  );
}
