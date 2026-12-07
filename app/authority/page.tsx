"use client";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, Check, ClipboardCheck, FileSearch, Handshake, Map as MapIcon, ShieldAlert, Shuffle, type LucideIcon } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow } from "@/lib/session";
import { OFFICES, PLANS, REGIONS } from "@/lib/data/seed";
import { trainingYear, yearOneCoverage, ESCALATION_LABEL, REFERRAL_MONTHS, RISK_INSPECT_AT, SESSION_CHECK_LABEL, escalation, riskScore } from "@/lib/domain/rules";
import type { SessionCheck } from "@/lib/domain/types";
import { Avatar, Chip, Explain, IconBadge, Meter, PageHeader, Section, Stat, type Tone } from "@/components/ui";

const CHECK_COLOR: Record<SessionCheck, string> = { confirmed: "bg-ok", review: "bg-warn", unavailable: "bg-ink-3" };

type Queue = { icon: LucideIcon; tone: Tone | "gold" | "deep"; n: number; label: string; sub: string; href: string };

function QueueCard({ q }: { q: Queue }) {
  const idle = q.n === 0;
  return (
    <Link href={q.href} className={`card-edge card group flex items-start gap-3 p-4 transition-colors hover:bg-bg ${idle ? "opacity-70" : ""}`}
      style={{ ["--edge" as string]: idle ? "var(--color-line)" : `var(--color-${q.tone === "gold" ? "gold" : q.tone === "deep" ? "deep" : q.tone === "risk" ? "risk" : q.tone === "warn" ? "warn" : "primary"})` }}>
      <IconBadge icon={q.icon} tone={idle ? "neutral" : q.tone} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2"><b className="num text-[26px] leading-none">{q.n}</b><span className="font-semibold">{q.label}</span></span>
        <span className="mt-1 block text-[12.5px] text-ink-3">{q.sub}</span>
      </span>
      <ArrowLeft size={16} className="mt-1 text-ink-3 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
    </Link>
  );
}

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
  const risk = OFFICES.map((office) => ({ office, ...riskScore({ office, trainees: s.trainees, reports: s.reports, justifications: s.justifications, contacts: s.contacts, inspections: s.inspections, now, plans: PLANS, placements: s.placements }) }))
    .sort((a, b) => b.score - a.score);
  const round = s.matchRounds[0];
  const licences = s.licenceApps.filter((a) => a.step === "authority").length;
  const submitted = s.reports.filter((r) => r.status === "submitted").length;
  const proposed = s.placements.filter((p) => p.status === "proposed").length;
  const visitResults = s.inspections.filter((i) => i.status === "done" && !i.decision).length;
  const seats = REGIONS.reduce((a, r) => a + r.seats, 0);
  const seekers = REGIONS.reduce((a, r) => a + r.seekers, 0);

  const queues: Queue[] = [
    { icon: BadgeCheck, tone: "gold", n: licences, label: "طلب رخصة", sub: "شهادة إتمام التدريب", href: "/authority/licences" },
    { icon: ClipboardCheck, tone: "primary", n: submitted, label: "تقرير شهري", sub: "بانتظار التحقق والاعتماد", href: "/authority/reports" },
    { icon: ShieldAlert, tone: attention.some((a) => a.e.stage === "referred") ? "risk" : "warn", n: attention.length, label: "حالة تصعيد", sub: `تأخر تقرير أو ${REFERRAL_MONTHS} أشهر دون تواصل`, href: "/authority/escalations" },
    { icon: FileSearch, tone: "deep", n: visitResults, label: "نتيجة زيارة", sub: "تنتظر قرار المختص", href: "/authority/escalations" },
    { icon: Handshake, tone: "primary", n: proposed + uncovered.length, label: "فجوة تغطية", sub: proposed ? `منها ${proposed} باتفاقية مقترحة` : "أنواع قضايا دون تغطية", href: "/authority/coverage" },
    { icon: Shuffle, tone: "deep", n: round ? Object.keys(round.traineeRanks).length : 0, label: "متقدم في الدورة", sub: round ? (round.status === "matched" ? "اكتملت المطابقة" : "الدورة مفتوحة للترتيب") : "لا دورة", href: "/authority/match" },
  ];

  return (
    <div>
      <PageHeader title="لوحة متابعة التدريب" purpose="الإدارة العامة لشؤون المتدربين" />

      <div className="kpis">
        <Stat label="متدربون في التدريب" value={training.length} source="المصدر: ناجز (التسجيل) و مِراس" />
        <Stat label="مكاتب تدريب" value={OFFICES.length} source="المصدر: وزارة العدل" />
        <Stat label="جلسات في التقارير" value={sessions.length} source="المصدر: ناجز" />
        <Stat label="زيارات مجدولة" value={s.inspections.filter((i) => i.status === "scheduled").length} source="المصدر: إدارة الرقابة الميدانية" href="/authority/escalations" />
      </div>

      <Section title="قائمة العمل" hint="كل بطاقة تفتح الصفحة التي يُنجز فيها العمل.">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{queues.filter((q) => q.n > 0).map((q) => <QueueCard key={q.label} q={q} />)}</div>
        {queues.some((q) => q.n === 0) && (
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12.5px] text-ink-3">
            <span className="inline-flex items-center gap-1 font-semibold text-ok"><Check size={14} aria-hidden="true" /> لا شيء ينتظرك في:</span>
            {queues.filter((q) => q.n === 0).map((q) => <Link key={q.label} href={q.href} className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-1 hover:border-primary hover:text-primary"><q.icon size={13} aria-hidden="true" />{q.label}</Link>)}
          </p>
        )}
      </Section>

      <div className="grid gap-x-6 xl:grid-cols-[1.2fr_1fr]">
        <Section title="تحتاج متابعة" count={attention.length} action={<Link href="/authority/escalations" className="btn btn-quiet btn-sm">كل الحالات <ArrowLeft size={14} aria-hidden="true" /></Link>}>
          <ul className="card divide-y divide-line-soft">
            {attention.slice(0, 5).map(({ t, e }) => (
              <li key={t.id} className="flex items-center gap-3 p-3">
                <Avatar name={t.name} size={32} />
                <span className="min-w-0 flex-1"><span className="block font-semibold">{t.name}</span><span className="block truncate text-[12px] text-ink-3">{OFFICES.find((o) => o.id === t.officeId)?.name}</span></span>
                <span className="text-[12.5px] text-ink-2"><b className="num">{e.silentMonths}</b> شهر دون تقرير</span>
                <Chip tone={e.stage === "referred" ? "risk" : "warn"}>{ESCALATION_LABEL[e.stage]}</Chip>
              </li>
            ))}
            {attention.length === 0 && <li className="p-4 text-ink-3">لا حالات.</li>}
          </ul>
        </Section>

        <Section title="التحقق من الجلسات" action={<Link href="/authority/reports" className="btn btn-quiet btn-sm">التحقق <ArrowLeft size={14} aria-hidden="true" /></Link>}>
          <div className="card p-4">
            <div className="flex h-3 overflow-hidden rounded-full" role="img" aria-label={mix.map((m) => `${SESSION_CHECK_LABEL[m.c]} ${m.n}`).join("، ")}>
              {mix.map((m) => <span key={m.c} className={`bar-grow ${CHECK_COLOR[m.c]}`} style={{ width: `${(m.n / Math.max(1, sessions.length)) * 100}%` }} />)}
            </div>
            <ul className="mt-3 grid gap-2 text-[14px]">
              {mix.map((m) => (
                <li key={m.c} className="flex items-center gap-2"><span className={`size-2.5 rounded-[2px] ${CHECK_COLOR[m.c]}`} aria-hidden="true" />{SESSION_CHECK_LABEL[m.c]}<b className="num ms-auto">{m.n}</b></li>
              ))}
            </ul>
            <div className="mt-3"><Explain term="بيانات التحقق غير متاحة">لا يوجد سجل كافٍ لتأكيد الحضور، كأن يحضر المتدرب بصفة مستمع. لا يعني ذلك رفض الجلسة، بل يُطلب توضيح.</Explain></div>
          </div>
        </Section>
      </div>

      <div className="grid gap-x-6 xl:grid-cols-[1.2fr_1fr]">
        <Section title="أعلى المكاتب في درجة المخاطر" hint={`توصية فقط. تُقترح زيارة عند ${RISK_INSPECT_AT} فأكثر، والقرار لمختص الهيئة.`} action={<Link href="/authority/escalations" className="btn btn-quiet btn-sm">الزيارات <ArrowLeft size={14} aria-hidden="true" /></Link>}>
          <ul className="card divide-y divide-line-soft">
            {risk.slice(0, 3).map(({ office, score, factors }) => (
              <li key={office.id} className="grid grid-cols-[1fr_120px] items-center gap-3 p-3">
                <span className="min-w-0"><span className="block font-semibold">{office.name}</span><span className="block truncate text-[12px] text-ink-3">{office.city} · {factors.length ? factors.map((f) => f.label).join("، ") : "لا مؤشرات"}</span></span>
                <span className="flex items-center gap-2"><b className="num w-7">{score}</b><span className="flex-1"><Meter pct={score} tone={score >= RISK_INSPECT_AT ? "risk" : score >= 30 ? "warn" : "ok"} marker={RISK_INSPECT_AT} markerLabel={`حدّ اقتراح الزيارة: ${RISK_INSPECT_AT}`} /></span></span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="الطاقة الاستيعابية">
          <Link href="/authority/match" className="panel-deep group flex items-center gap-4 p-5">
            <MapIcon size={30} strokeWidth={1.5} className="text-[#7FD1AE]" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] text-white/70">مقاعد منشورة مقابل الباحثين عن تدريب</span>
              <span className="num block text-[24px] font-bold" dir="ltr">{seats.toLocaleString("en")} / {seekers.toLocaleString("en")}</span>
              <span className="block text-[12px] text-white/60">13 منطقة · المصدر: مِراس وسجل المتدربين</span>
            </span>
            <ArrowLeft size={18} className="transition-transform group-hover:-translate-x-1" aria-hidden="true" />
          </Link>
        </Section>
      </div>
    </div>
  );
}
