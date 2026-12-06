"use client";
import Link from "next/link";
import { ArrowLeft, BookOpen, Briefcase, Shuffle, CalendarClock, FileText, Gavel, Landmark, ListTodo, Mail, Target } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { OFFICES, PLANS, SUPERVISORS } from "@/lib/data/seed";
import { REPORT_DUE_DAY, REPORT_STATUS_LABEL, SPECIALIZATION_PICK_MONTH, TASK_STATUS_LABEL, YEAR_LABEL, YEAR_ONE_MONTHS, addMonths, dateLabel, hostName, monthKey, monthLabel, planProgress, trainingMonth, trainingYear, AREA_LABEL } from "@/lib/domain/rules";
import { passportFor } from "@/lib/passport";
import { CoverageList } from "@/components/coverage";
import type { Trainee } from "@/lib/domain/types";
import { BrickBar, Chip, Meter, NextStep, PageHeader, Ring, Section, SourceTag, Stat } from "@/components/ui";
import { isReady } from "@/components/shell/nav";

export default function TraineeHome() {
  const account = useAccount()!;
  const trainees = useStore((s) => s.trainees);
  const t = trainees.find((x) => x.id === account.refId)!;
  if (t.stage === "graduate") return <GraduateHome t={t} />;
  return <TrainingHome t={t} />;
}

function TrainingHome({ t }: { t: Trainee }) {
  const { reports, tasks, placements, updatePlacement, log } = useStore();
  const toSign = placements.filter((p) => p.traineeId === t.id && p.status === "proposed" && !p.agreement?.trainee);
  const now = appNow();
  const office = OFFICES.find((o) => o.id === t.officeId);
  const supervisor = SUPERVISORS.find((s) => s.id === t.supervisorId);
  const plan = PLANS.find((p) => p.id === t.planId);
  const mine = reports.filter((r) => r.traineeId === t.id);

  const openMonth = addMonths(monthKey(now), -1);
  const openReport = mine.find((r) => r.month === openMonth);
  const daysLeft = Math.max(0, REPORT_DUE_DAY - now.getUTCDate());
  const passport = passportFor(t, { reports, tasks, placements }, now);
  const month = trainingMonth(t, now);
  const year = trainingYear(t, now);
  const done = passport.filter((p) => p.status === "done").length;
  const progress = plan ? planProgress(plan, tasks.filter((k) => k.traineeId === t.id), mine) : [];
  const monthTasks = tasks.filter((k) => k.traineeId === t.id && (k.month === openMonth || k.status === "assigned"));

  const reportSent = openReport && (openReport.status === "submitted" || openReport.status === "approved");
  const returned = openReport?.status === "returned";

  const sessions = mine.flatMap((r) => r.sessions);
  const confirmed = sessions.filter((x) => x.check === "confirmed").length;
  const openTasks = monthTasks.filter((k) => k.status === "assigned").length;
  const gaps = progress.filter(({ item, pct }) => (!item.year || item.year === year) && pct < 100).length;

  return (
    <div>
      <PageHeader title={`مرحبًا ${t.name.split(" ")[0]}`}
        meta={<><Chip tone="primary">{YEAR_LABEL[year]}</Chip><Chip>الشهر <span className="num">{month}</span> من <span className="num">24</span></Chip>{office && <Chip dot={false}>{office.name}</Chip>}</>}
        action={<>
          {isReady("/trainee/licence") && <Link href="/trainee/licence" className="btn btn-secondary"><Landmark size={16} aria-hidden="true" /> جواز الرخصة</Link>}
          {!reportSent && isReady("/trainee/report") && <Link href="/trainee/report" className="btn btn-primary"><FileText size={16} aria-hidden="true" /> {returned ? "عدّل التقرير" : "رفع التقرير"}</Link>}
        </>} />

      <NextStep
        figure={reportSent ? undefined : { value: daysLeft, label: daysLeft === 1 ? "يوم" : "أيام" }}
        status={reportSent ? REPORT_STATUS_LABEL[openReport!.status] : returned ? REPORT_STATUS_LABEL.returned : `مستحق قبل ${REPORT_DUE_DAY} ${monthLabel(monthKey(now)).split(" ")[0]}`}
        title={reportSent
          ? (openReport!.status === "approved" ? `اعتمد ${supervisor?.name} تقرير ${monthLabel(openMonth)}` : `أُرسل تقرير ${monthLabel(openMonth)}`)
          : returned ? `عدّل تقرير ${monthLabel(openMonth)} وأعد إرساله` : `تقرير ${monthLabel(openMonth)}`}
        body={reportSent ? (openReport!.status === "approved" ? undefined : `بانتظار اعتماد ${supervisor?.name}`)
          : returned ? `ملاحظة المشرف: «${openReport!.reviewNote}»` : "المهام ← الجلسات ← الإرسال"}
        action={!reportSent && isReady("/trainee/report") ? <Link href="/trainee/report" className="btn btn-light">{returned ? "عدّل التقرير" : openReport ? "أكمل التقرير" : "ابدأ التقرير"} <ArrowLeft size={16} aria-hidden="true" /></Link> : undefined}
      />

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Link href="/trainee/licence" className="card flex flex-col items-start gap-2 p-4 sm:flex-row sm:items-center sm:gap-4">
          <Ring done={done} total={passport.length} />
          <span><span className="block text-[13px] font-semibold text-ink-2">متطلبات الرخصة</span><span className="block text-[11.5px] text-ink-3">المصدر: الهيئة وناجز ووزارة العدل</span></span>
        </Link>
        <Stat icon={CalendarClock} label="مدة التدريب" value={<>{month}<span className="text-[15px] text-ink-3">/24</span></>} source="المصدر: ناجز (تاريخ التسجيل)" />
        <Stat icon={Gavel} tone="ok" label="جلسات مؤكدة" value={confirmed} source={`من ${sessions.length} جلسة · ناجز`} />
        <Stat icon={ListTodo} tone={openTasks ? "info" : undefined} label="مهام مفتوحة" value={openTasks} source="المصدر: خطة التدريب" />
      </div>

      <div className="mt-2 grid gap-x-6 xl:grid-cols-[1.25fr_1fr]">
        <div>
          <Section title="مهام الشهر" count={monthTasks.length} hint={plan ? `من خطة: ${plan.title}` : undefined}>
            <div className="card overflow-x-auto">
              <table className="dtable">
                <thead><tr><th>المهمة</th><th className="hide-sm">بند الخطة</th><th>الموعد</th><th>الحالة</th></tr></thead>
                <tbody>
                  {monthTasks.map((k) => (
                    <tr key={k.id}>
                      <td className="font-semibold">{k.title}</td>
                      <td className="hide-sm text-ink-2">{plan?.items.find((i) => i.id === k.planItemId)?.title}</td>
                      <td className="num whitespace-nowrap text-ink-2">{dateLabel(k.due)}</td>
                      <td><Chip tone={k.status === "assigned" ? "info" : "ok"}>{TASK_STATUS_LABEL[k.status]}</Chip></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <Section title="تقدّم الخطة" count={gaps} hint={`${plan?.basis ?? ""} اعتمدتها ${plan?.approvedBy ?? ""}`}>
            <ul className="card grid gap-x-6 gap-y-3 p-4 sm:grid-cols-2">
              {progress.filter(({ item }) => !item.year || item.year === year).map(({ item, done: d, pct }) => (
                <li key={item.id}>
                  <span className="mb-1 flex items-baseline justify-between gap-2 text-[13px]">
                    <span className="truncate font-semibold">{item.title}{item.specialization && t.specialization ? ` (${AREA_LABEL[t.specialization]})` : ""}</span>
                    <span className="num shrink-0 text-ink-3" dir="ltr">{d}/{item.requiredCount}</span>
                  </span>
                  <Meter pct={pct} tone={pct >= 100 ? "ok" : "primary"} />
                </li>
              ))}
            </ul>
          </Section>
        </div>

        <div>
          {year === 1 && plan && office && (
            <Section title="التأسيس الشامل" hint="تشترط الهيئة في السنة الأولى حضور كل أنواع القضايا في الخطة. ما لا يغطيه مكتبك يُغطّى بتدريب تكميلي. المصدر: بُنيان وناجز.">
              {toSign.map((p) => (
                <div key={p.id} className="card mb-3 flex flex-wrap items-center justify-between gap-3 border-warn bg-warn-wash/40 p-3">
                  <p className="text-[13px]"><span className="block text-[14px] font-bold">اتفاقية تدريب تكميلي بانتظار موافقتك</span>
                    {AREA_LABEL[p.caseType]} · {hostName(p, OFFICES)} · <span className="num">{dateLabel(p.from)}</span> إلى <span className="num">{dateLabel(p.to)}</span> · تعهد بالسرية</p>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => {
                    updatePlacement(p.id, { agreement: { ...p.agreement!, trainee: true } });
                    void log({ actor: t.name, role: "trainee", action: "موافقة المتدرب على اتفاقية تدريب تكميلي", refId: p.id, payload: { caseType: p.caseType } });
                  }}>أوافق وأتعهد بالسرية</button>
                </div>
              ))}
              <div id="coverage" className="scroll-mt-24"><CoverageList t={t} plan={plan} office={office} placements={placements} tasks={tasks} reports={reports} /></div>
            </Section>
          )}

          <Section title={year === 1 ? "تخصص السنة الثانية" : "التخصص"} hint={`يُتاح الاختيار من الشهر ${SPECIALIZATION_PICK_MONTH}، وتبدأ السنة الثانية بعد الشهر ${YEAR_ONE_MONTHS}.`}>
            <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
              <span className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-ui bg-brick-wash text-brick"><Target size={18} aria-hidden="true" /></span>
                <span>
                  <span className="block font-bold">{t.specialization ? AREA_LABEL[t.specialization] : "لم يُختر"}</span>
                  <span className="block text-[12px] text-ink-3">{t.specialization ? (year === 1 ? "يبدأ مع السنة الثانية" : "مسارك الحالي") : month >= SPECIALIZATION_PICK_MONTH ? "الاختيار متاح الآن" : `من الشهر ${SPECIALIZATION_PICK_MONTH}`}</span>
                </span>
              </span>
              {!t.specialization && month >= SPECIALIZATION_PICK_MONTH && isReady("/trainee/profile") && <Link href="/trainee/profile#specialization" className="btn btn-secondary btn-sm">اختر التخصص</Link>}
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}

function GraduateHome({ t }: { t: Trainee }) {
  const { reports, tasks, placements, seats, matchRounds, invitations, setInvitationStatus } = useStore();
  const round = matchRounds[0];
  const ranks = round?.traineeRanks[t.id] ?? [];
  const result = round?.status === "matched" ? round.result?.[t.id] : undefined;
  const mine = invitations.filter((i) => i.traineeId === t.id);
  const passport = passportFor(t, { reports, tasks, placements }, appNow());
  const done = passport.filter((p) => p.status === "done").length;
  const matchedOffice = result ? OFFICES.find((o) => o.id === seats.find((s) => s.id === result)?.officeId) : undefined;

  return (
    <div>
      <PageHeader title={`مرحبًا ${t.name.split(" ")[0]}`}
        meta={<><Chip tone="brick">خريج</Chip><Chip dot={false}>{t.city}</Chip><Chip tone={t.registryVisible ? "ok" : "neutral"}>{t.registryVisible ? "ظاهر في السجل" : "مخفي من السجل"}</Chip></>}
        action={isReady("/trainee/opportunities") ? <Link href="/trainee/opportunities" className="btn btn-primary"><Briefcase size={16} aria-hidden="true" /> تصفّح المقاعد</Link> : undefined} />

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Shuffle} label="مقاعد في ترتيبك" value={ranks.length} source={round ? `يُغلق ${dateLabel(round.closesAt)}` : "لا دورة مفتوحة"} />
        <Stat icon={Mail} tone={mine.some((i) => i.status === "sent") ? "info" : undefined} label="دعوات مقابلة" value={mine.length} source="من المكاتب عبر السجل" />
        <Stat icon={BookOpen} label="التدريب النظري" value={`${t.theoretical.progressPct}%`} source="المصدر: الهيئة" />
        <Stat icon={Landmark} label="متطلبات الرخصة" value={<>{done}<span className="text-[15px] text-ink-3">/{passport.length}</span></>} source="جواز الرخصة" />
      </div>

      <NextStep
        status="دورة المطابقة"
        title={result !== undefined ? (matchedOffice ? `تمت مطابقتك مع ${matchedOffice.name}` : "لم تتم مطابقتك في هذه الدورة")
          : ranks.length ? <>قائمة ترتيبك محفوظة: <span className="num">{ranks.length}</span> مقاعد</> : "رتّب المقاعد في دورة المطابقة"}
        body={result !== undefined ? (matchedOffice ? "سيتواصل معك المكتب لتوقيع العقد في قوى بالشروط المعلنة نفسها." : "يبقى ملفك ظاهرًا في السجل، وتُفتح الدورة التالية بعد ثلاثة أشهر.")
          : ranks.length ? `تُعلن نتائج ${round.title} بعد ${dateLabel(round.closesAt)}. يمكنك تعديل الترتيب حتى ذلك الحين.`
          : `${round ? `يُغلق الترتيب في ${dateLabel(round.closesAt)}. ` : ""}اختر المقاعد التي تناسبك ورتّبها بحسب رغبتك.`}
        action={isReady("/trainee/opportunities") ? <Link href="/trainee/opportunities" className="btn btn-light">{result !== undefined ? "التفاصيل" : ranks.length ? "راجع ترتيبك" : "تصفّح المقاعد"} <ArrowLeft size={18} aria-hidden="true" /></Link> : undefined}
      />

      {mine.length > 0 && (
        <Section title="دعوات المكاتب" hint="وصلتك لأن ملفك ظاهر في سجل المتدربين.">
          <ul className="flex flex-col gap-2">
            {mine.map((inv) => {
              const o = OFFICES.find((x) => x.id === inv.officeId)!;
              return (
                <li key={inv.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
                  <span className="flex items-start gap-3">
                    <Mail size={20} className="mt-1 shrink-0 text-primary" aria-hidden="true" />
                    <span><span className="block font-semibold">{o.name} يدعوك لمقابلة</span><span className="text-[13px] text-ink-3">{o.city} · {dateLabel(inv.at)}</span></span>
                  </span>
                  {inv.status === "sent" ? (
                    <span className="flex gap-2">
                      <button type="button" className="btn btn-secondary" onClick={() => setInvitationStatus(inv.id, "accepted")}>اقبل الدعوة</button>
                      <button type="button" className="btn btn-quiet" onClick={() => setInvitationStatus(inv.id, "declined")}>اعتذر</button>
                    </span>
                  ) : <Chip tone={inv.status === "accepted" ? "ok" : "neutral"}>{inv.status === "accepted" ? "قبلت الدعوة" : "اعتذرت"}</Chip>}
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      <Section title="جاهزيتك" hint="أكمل التدريب النظري الآن لتبدأ التدريب العملي جاهزًا."
        action={isReady("/trainee/profile") ? <Link href="/trainee/profile#readiness" className="btn btn-quiet">التفاصيل</Link> : undefined}>
        <div className="card p-5">
          <div className="flex items-baseline justify-between">
            <p className="num text-[28px] font-bold">{t.theoretical.progressPct}% <span className="text-[16px] font-semibold text-ink-2">من التدريب النظري</span></p>
            {t.theoretical.track !== "none" && <SourceTag source={t.theoretical.track} />}
          </div>
          <div className="mt-3"><BrickBar done={Math.round(t.theoretical.progressPct / 10)} total={10} /></div>
          <p className="mt-3 text-[14px] text-ink-2">ملفك في السجل: {t.registryVisible ? "ظاهر للمكاتب" : "مخفي"} · {t.city} · {t.interests.map((a) => AREA_LABEL[a]).join("، ")}</p>
        </div>
      </Section>

      <Section title="رحلتك إلى الرخصة" hint="تكتمل بقية المتطلبات بعد التعاقد مع مكتب."
        action={isReady("/trainee/licence") ? <Link href="/trainee/licence" className="btn btn-quiet">التفاصيل</Link> : undefined}>
        <div className="card p-5">
          <p className="num text-[22px] font-bold">{done} <span className="text-[15px] font-semibold text-ink-2">من {passport.length} متطلبات</span></p>
          <div className="mt-3"><BrickBar done={done} total={passport.length} courses={2} /></div>
        </div>
      </Section>
    </div>
  );
}
