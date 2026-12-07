"use client";
import Link from "next/link";
import { ArrowLeft, Briefcase, Compass, FileText, Landmark, ListTodo, Mail } from "lucide-react";
import { najiz } from "@/lib/integrations";
import { DeadlineChip, TimeBar, WeekStrip, dueText } from "@/components/deadlines";
import { PlanTrack } from "@/components/progress";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { OFFICES, PLANS, SUPERVISORS } from "@/lib/data/seed";
import { REPORT_DUE_DAY, REPORT_STATUS_LABEL, SESSION_ROLE_LABEL, SPECIALIZATION_PICK_MONTH, TASK_STATUS_LABEL, YEAR_LABEL, YEAR_ONE_MONTHS, addMonths, dateLabel, dayName, deadline, hostName, isoDay, monthKey, monthLabel, planProgress, taskDeadline, trainingMonth, trainingYear, AREA_LABEL } from "@/lib/domain/rules";
import { passportFor } from "@/lib/passport";
import { CoverageList } from "@/components/coverage";
import type { Trainee } from "@/lib/domain/types";
import { Avatar, BrickBar, Chip, EmptyState, IconBadge, Meter, NextStep, PageHeader, Ring, Section, SourceTag, Stat } from "@/components/ui";
import { CircularStrip } from "@/components/center";
import { isReady } from "@/components/shell/nav";

export default function TraineeHome() {
  const account = useAccount()!;
  const trainees = useStore((s) => s.trainees);
  const t = trainees.find((x) => x.id === account.refId)!;
  if (t.stage === "graduate") return <GraduateHome t={t} />;
  return <TrainingHome t={t} />;
}

function TrainingHome({ t }: { t: Trainee }) {
  const { reports, tasks, placements, licenceApps, hearings: allHearings } = useStore();
  const toSign = placements.filter((p) => p.traineeId === t.id && p.status === "proposed" && !p.agreement?.trainee);
  const now = appNow();
  const office = OFFICES.find((o) => o.id === t.officeId);
  const supervisor = SUPERVISORS.find((s) => s.id === t.supervisorId);
  const plan = PLANS.find((p) => p.id === t.planId);
  const mine = reports.filter((r) => r.traineeId === t.id);
  const myTasks = tasks.filter((k) => k.traineeId === t.id);

  const openMonth = addMonths(monthKey(now), -1);
  const openReport = mine.find((r) => r.month === openMonth);
  const daysLeft = Math.max(0, REPORT_DUE_DAY - now.getUTCDate());
  const passport = passportFor(t, { reports, tasks, placements, licenceApps }, now);
  const month = trainingMonth(t, now);
  const year = trainingYear(t, now);
  const done = passport.filter((p) => p.status === "done").length;
  const progress = plan ? planProgress(plan, myTasks, mine) : [];
  const open = myTasks.filter((k) => k.status === "assigned" || k.status === "in_progress").sort((a, b) => taskDeadline(a).getTime() - taskDeadline(b).getTime());
  const waiting = myTasks.filter((k) => k.status === "done");
  // One source for hearings: the office registers the trainee on the sessions calendar, and that feeds this page too.
  const fromNajiz = najiz.upcoming(t.id, isoDay(now));
  const hearings = allHearings.filter((h) => h.traineeIds.includes(t.id) && h.date >= isoDay(now))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .map((h) => fromNajiz.find((x) => x.ref === h.ref) ?? { ...h, traineeId: t.id, role: "assisting" as const, planItemId: "" });
  const overdue = open.filter((k) => deadline(k, now).state === "overdue").length;

  const reportSent = openReport && (openReport.status === "submitted" || openReport.status === "approved");
  const returned = openReport?.status === "returned";
  const sessions = mine.flatMap((r) => r.sessions);
  const confirmed = sessions.filter((x) => x.check === "confirmed").length;
  const planPct = progress.length ? Math.round(progress.filter(({ item }) => !item.year || item.year === year).reduce((a, p, _, arr) => a + p.pct / arr.length, 0)) : 0;
  const licensing = t.stage === "licensing" || t.stage === "licensed";

  return (
    <div>
      <PageHeader title={`مرحبًا ${t.name.split(" ")[0]}`}
        meta={<><Chip tone="primary">{licensing ? "اكتمل التدريب" : YEAR_LABEL[year]}</Chip><Chip>الشهر <span className="num">{Math.min(month, 24)}</span> من <span className="num">24</span></Chip>{office && <Chip>{office.name}</Chip>}</>}
        action={<>
          <Link href="/trainee/plan" className="btn btn-secondary"><ListTodo size={16} aria-hidden="true" /> خطتي ومهامي</Link>
          {licensing ? <Link href="/trainee/licence" className="btn btn-accent"><Landmark size={16} aria-hidden="true" /> طلب الرخصة</Link>
            : !reportSent && isReady("/trainee/report") && <Link href="/trainee/report" className="btn btn-primary"><FileText size={16} aria-hidden="true" /> {returned ? "عدّل التقرير" : "رفع التقرير"}</Link>}
        </>} />
      <CircularStrip />

      {licensing && (
        <div className="panel-deep mb-4 flex flex-wrap items-center gap-5 p-5">
          <Ring pct={(done / passport.length) * 100} size={76} tone="light"><span className="num text-[18px] font-bold">{done}/{passport.length}</span></Ring>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] text-white/65">جواز الرخصة</p>
            <p className="text-[20px] font-bold">{done === passport.length ? "كل المتطلبات مكتملة. طلب الرخصة جاهز للإرسال." : "متطلبات الرخصة"}</p>
            <p className="text-[13px] text-white/65">يُجمع الملف من ناجز وقوى والتأمينات ووزارة العدل والهيئة.</p>
          </div>
          <Link href="/trainee/licence" className="btn btn-light btn-lg">افتح طلب الرخصة <ArrowLeft size={16} aria-hidden="true" /></Link>
        </div>
      )}

      {!licensing && (
        <section className="panel-deep p-5" aria-labelledby="week">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="week" className="text-[17px] font-bold">أسبوعان أمامك</h2>
              <p className="text-[13px] text-white/65"><span className="num">{open.length}</span> مهام مفتوحة · <span className="num">{hearings.length}</span> جلسات في ناجز{overdue ? <> · <span className="font-semibold text-[#F3A79F]"><span className="num">{overdue}</span> متأخرة</span></> : null}</p>
            </div>
            <div className="flex gap-1.5"><Link href="/trainee/calendar" className="btn btn-ghost-light btn-sm">التقويم الكامل</Link><Link href="/trainee/plan" className="btn btn-ghost-light btn-sm">كل المهام <ArrowLeft size={14} aria-hidden="true" /></Link></div>
          </div>
          <WeekStrip tasks={myTasks} hearings={hearings} now={now} dark />
        </section>
      )}

      {!licensing && <NextStep
        figure={reportSent ? undefined : { value: daysLeft, label: daysLeft === 1 ? "يوم" : "أيام" }}
        status={reportSent ? REPORT_STATUS_LABEL[openReport!.status] : returned ? REPORT_STATUS_LABEL.returned : `مستحق قبل ${REPORT_DUE_DAY} ${monthLabel(monthKey(now)).split(" ")[0]}`}
        title={reportSent
          ? (openReport!.status === "approved" ? `اعتمد ${supervisor?.name} تقرير ${monthLabel(openMonth)}` : `أُرسل تقرير ${monthLabel(openMonth)}`)
          : returned ? `عدّل تقرير ${monthLabel(openMonth)} وأعد إرساله` : `تقرير ${monthLabel(openMonth)}`}
        body={reportSent ? (openReport!.status === "approved" ? undefined : `بانتظار اعتماد ${supervisor?.name}`)
          : returned ? `ملاحظة المشرف: «${openReport!.reviewNote}»` : "المهام ← الجلسات ← الإرسال"}
        action={!reportSent && isReady("/trainee/report") ? <Link href="/trainee/report" className="btn btn-primary">{returned ? "عدّل التقرير" : openReport ? "أكمل التقرير" : "ابدأ التقرير"} <ArrowLeft size={16} aria-hidden="true" /></Link> : undefined}
      />}

      <div className="kpis mt-4">
        <Stat label="متطلبات الرخصة" value={<>{done}<span className="text-[15px] text-ink-3"> من {passport.length}</span></>} source="الهيئة · ناجز · وزارة العدل" href="/trainee/licence">
          <div className="mt-2"><BrickBar done={done} total={passport.length} /></div>
        </Stat>
        <Stat label="تقدّم الخطة" value={`${planPct}%`} source={licensing ? "السنتان" : `بنود ${YEAR_LABEL[year].split(":")[0]}`} href="/trainee/plan"><div className="mt-2"><Meter pct={planPct} /></div></Stat>
        <Stat tone="ok" label="جلسات مؤكدة" value={confirmed} source={`من ${sessions.length} جلسة · ناجز`} />
        <Stat tone={waiting.length ? "info" : undefined} label="بانتظار اعتماد المشرف" value={waiting.length} source="مهام سلّمتها" href="/trainee/plan" />
      </div>

      <div className="mt-2 grid gap-x-6 xl:grid-cols-[1.3fr_1fr]">
        <div>
          {!licensing && (
            <Section title="مواعيد التسليم" count={open.length} action={<Link href="/trainee/plan" className="btn btn-quiet btn-sm">خطتي <ArrowLeft size={14} aria-hidden="true" /></Link>}>
              {open.length === 0 ? <EmptyState title="لا مهام مفتوحة" body="حين يسند لك المشرف مهمة من الخطة تظهر هنا بموعدها." /> : (
                <ul className="card divide-y divide-line-soft">
                  {open.slice(0, 5).map((k) => {
                    const item = plan?.items.find((i) => i.id === k.planItemId);
                    return (
                      <li key={k.id}>
                        <Link href={`/trainee/plan?task=${k.id}`} className="grid gap-2 px-4 py-3 hover:bg-bg sm:grid-cols-[1fr_auto] sm:items-center">
                          <span className="min-w-0">
                            <span className="flex items-center gap-2 font-semibold">{k.priority === "high" && <span className="size-2 shrink-0 rounded-full bg-brick" title="أولوية عالية" />}<span className="truncate">{k.title}</span></span>
                            <span className="mt-0.5 block text-[12.5px] text-ink-3">{item?.title} · <span className="num">{dueText(k)}</span></span>
                            <span className="mt-2 block max-w-xs"><TimeBar task={k} now={now} /></span>
                          </span>
                          <span className="flex items-center gap-2"><Chip tone={k.status === "in_progress" ? "info" : "neutral"}>{TASK_STATUS_LABEL[k.status]}</Chip><DeadlineChip task={k} now={now} /></span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Section>
          )}

          {!licensing && hearings.length > 0 && (
            <Section title="جلساتك القادمة" count={hearings.length} hint="جلسات المكتب المسجّل حضورك فيها. المصدر: ناجز.">
              <ul className="grid gap-2 sm:grid-cols-2">
                {hearings.slice(0, 4).map((h) => (
                  <li key={h.ref} className="card card-edge flex items-center gap-3 p-3" style={{ "--edge": "var(--color-primary)" } as React.CSSProperties}>
                    <span className="grid w-12 shrink-0 place-items-center rounded-[8px] bg-primary-wash py-1 text-primary">
                      <span className="text-[10.5px] font-semibold">{dayName(h.date)}</span><span className="num text-[18px] font-bold leading-none">{Number(h.date.slice(8))}</span>
                    </span>
                    <span className="min-w-0 text-[13px]">
                      <span className="block truncate font-semibold text-[14px]">{h.court}</span>
                      <span className="block truncate text-ink-3"><span className="num">{h.time}</span> · {h.circuit} · {SESSION_ROLE_LABEL[h.role]}</span>
                      <span className="num block text-[11.5px] text-ink-3" dir="ltr">{h.ref}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <Section title="تقدّم الخطة" count={progress.filter(({ item, pct }) => (!item.year || item.year === year) && pct < 100).length} hint={`${plan?.basis ?? ""} اعتمدتها ${plan?.approvedBy ?? ""}`}>
            <ul className="card grid gap-x-6 gap-y-3 p-4 sm:grid-cols-2">
              {progress.filter(({ item }) => licensing || !item.year || item.year === year).map(({ item, done: d, pct }) => (
                <li key={item.id}>
                  <span className="mb-1 flex items-baseline justify-between gap-2 text-[13px]">
                    <span className="truncate font-semibold">{item.title}{item.specialization && t.specialization ? ` (${AREA_LABEL[t.specialization]})` : ""}</span>
                    <span className="num shrink-0 text-ink-3" dir="ltr">{d}/{item.requiredCount}</span>
                  </span>
                  <PlanTrack item={item} tasks={myTasks} reports={mine} tone={pct >= 100 ? "ok" : "primary"} expandable={false} />
                </li>
              ))}
            </ul>
          </Section>
        </div>

        <div>
          {year === 1 && plan && office && (
            <Section title="التأسيس الشامل" hint="تشترط الهيئة في السنة الأولى حضور كل أنواع القضايا في الخطة. ما لا يغطيه مكتبك يُغطّى بتدريب تكميلي. المصدر: مِراس وناجز.">
              {toSign.map((p) => (
                <div key={p.id} className="card mb-3 flex flex-wrap items-center justify-between gap-3 border-warn bg-warn-wash/40 p-3">
                  <p className="text-[13px]"><span className="block text-[14px] font-bold">اتفاقية تدريب تكميلي بانتظار موافقتك</span>
                    {AREA_LABEL[p.caseType]} · {hostName(p, OFFICES)} · <span className="num">{dateLabel(p.from)}</span> إلى <span className="num">{dateLabel(p.to)}</span> · تعهد بالسرية</p>
                  <Link href={`/trainee/agreements/${p.id}`} className="btn btn-primary btn-sm">راجع الاتفاقية ووقّع</Link>
                </div>
              ))}
              <div id="coverage" className="scroll-mt-24"><CoverageList t={t} plan={plan} office={office} placements={placements} tasks={tasks} reports={reports} /></div>
            </Section>
          )}

          <Section title={year === 1 ? "تخصص السنة الثانية" : "التخصص"} hint={`يُتاح الاختيار من الشهر ${SPECIALIZATION_PICK_MONTH}، وتبدأ السنة الثانية بعد الشهر ${YEAR_ONE_MONTHS}.`}>
            <div className="card-sand flex flex-wrap items-center justify-between gap-3 p-4">
              <span className="flex items-center gap-3">
                <IconBadge icon={Compass} tone="gold" />
                <span>
                  <span className="block font-bold">{t.specialization ? AREA_LABEL[t.specialization] : "لم يُختر"}</span>
                  <span className="block text-[12px] text-ink-3">{t.specialization ? (year === 1 ? "يبدأ مع السنة الثانية" : "مسارك الحالي") : month >= SPECIALIZATION_PICK_MONTH ? "الاختيار متاح الآن" : `من الشهر ${SPECIALIZATION_PICK_MONTH}`}</span>
                </span>
              </span>
              {!t.specialization && month >= SPECIALIZATION_PICK_MONTH && isReady("/trainee/profile") && <Link href="/trainee/profile#specialization" className="btn btn-soft btn-sm">اختر التخصص</Link>}
            </div>
          </Section>

          <Section title="المشرف">
            <div className="card flex items-center gap-3 p-4">
              {supervisor && <Avatar name={supervisor.name} size={40} />}
              <span className="min-w-0 flex-1"><span className="block font-bold">{supervisor?.name}</span><span className="block text-[12.5px] text-ink-3">{office?.name} · <span className="num">{supervisor?.yearsPractice}</span> سنة في المهنة</span></span>
              {waiting.length > 0 && <Chip tone="info"><span className="num">{waiting.length}</span> بانتظاره</Chip>}
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}

function GraduateHome({ t }: { t: Trainee }) {
  const { reports, tasks, placements, seats, matchRounds, invitations, setInvitationStatus, licenceApps } = useStore();
  const round = matchRounds[0];
  const ranks = round?.traineeRanks[t.id] ?? [];
  const result = round?.status === "matched" ? round.result?.[t.id] : undefined;
  const mine = invitations.filter((i) => i.traineeId === t.id);
  const passport = passportFor(t, { reports, tasks, placements, licenceApps }, appNow());
  const done = passport.filter((p) => p.status === "done").length;
  const matchedOffice = result ? OFFICES.find((o) => o.id === seats.find((s) => s.id === result)?.officeId) : undefined;

  return (
    <div>
      <PageHeader title={`مرحبًا ${t.name.split(" ")[0]}`}
        meta={<><Chip tone="brick">خريج</Chip><Chip dot={false}>{t.city}</Chip><Chip tone={t.registryVisible ? "ok" : "neutral"}>{t.registryVisible ? "ظاهر في السجل" : "مخفي من السجل"}</Chip></>}
        action={isReady("/trainee/opportunities") ? <Link href="/trainee/opportunities" className="btn btn-primary"><Briefcase size={16} aria-hidden="true" /> تصفّح المقاعد</Link> : undefined} />

      <div className="kpis mt-4">
        <Stat label="مقاعد في ترتيبك" value={ranks.length} source={round ? `يُغلق ${dateLabel(round.closesAt)}` : "لا دورة مفتوحة"} />
        <Stat tone={mine.some((i) => i.status === "sent") ? "info" : undefined} label="دعوات مقابلة" value={mine.length} source="من المكاتب عبر السجل" />
        <Stat label="التدريب النظري" value={`${t.theoretical.progressPct}%`} source="المصدر: الهيئة" />
        <Stat label="متطلبات الرخصة" value={<>{done}<span className="text-[15px] text-ink-3">/{passport.length}</span></>} source="جواز الرخصة" />
      </div>

      <NextStep
        status="دورة المطابقة"
        title={result !== undefined ? (matchedOffice ? `تمت مطابقتك مع ${matchedOffice.name}` : "لم تتم مطابقتك في هذه الدورة")
          : ranks.length ? <>قائمة ترتيبك محفوظة: <span className="num">{ranks.length}</span> مقاعد</> : "رتّب المقاعد في دورة المطابقة"}
        body={result !== undefined ? (matchedOffice ? "سيتواصل معك المكتب لتوقيع العقد في قوى بالشروط المعلنة نفسها." : "يبقى ملفك ظاهرًا في السجل، وتُفتح الدورة التالية بعد ثلاثة أشهر.")
          : ranks.length ? `تُعلن نتائج ${round.title} بعد ${dateLabel(round.closesAt)}. يمكنك تعديل الترتيب حتى ذلك الحين.`
          : `${round ? `يُغلق الترتيب في ${dateLabel(round.closesAt)}. ` : ""}اختر المقاعد التي تناسبك ورتّبها بحسب رغبتك.`}
        action={isReady("/trainee/opportunities") ? <Link href="/trainee/opportunities" className="btn btn-primary">{result !== undefined ? "التفاصيل" : ranks.length ? "راجع ترتيبك" : "تصفّح المقاعد"} <ArrowLeft size={18} aria-hidden="true" /></Link> : undefined}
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

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <Section title="ترتيبك في الدورة" hint={round ? `يُغلق ${dateLabel(round.closesAt)}. المكاتب لا ترى ترتيبك.` : undefined} className="mt-0"
            action={isReady("/trainee/opportunities") ? <Link href="/trainee/opportunities" className="btn btn-soft btn-sm">عدّل الترتيب</Link> : undefined}>
            {ranks.length === 0 ? <EmptyState title="لم ترتّب مقاعد بعد" body="أضف المقاعد التي تناسبك ثم رتّبها بحسب رغبتك قبل الإغلاق." /> : (
              <ol className="card divide-y divide-line-soft">
                {ranks.map((id, i) => {
                  const seat = seats.find((x) => x.id === id);
                  const o = seat && OFFICES.find((x) => x.id === seat.officeId);
                  if (!seat || !o) return null;
                  return (
                    <li key={id} className="flex items-center gap-3 p-3">
                      <span className={`num grid size-8 shrink-0 place-items-center rounded-full font-bold ${i === 0 ? "bg-brick text-white" : "bg-bg text-ink-2"}`}>{i + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{seat.title || o.name}</span>
                        <span className="text-[12.5px] text-ink-3">{o.name} · {seat.practiceAreas.map((x) => AREA_LABEL[x]).join("، ")}</span>
                      </span>
                      <span className="text-end text-[12.5px]">
                        <span className="num block font-bold">{seat.stipend.toLocaleString("en")} ر.س</span>
                        <span className="num text-ink-3">{seat.hoursPerWeek} ساعة</span>
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
          </Section>
          {(() => {
            const picks = seats.filter((x) => x.state !== "draft" && x.city === t.city && !ranks.includes(x.id) && x.practiceAreas.some((a) => t.interests.includes(a))).slice(0, 2);
            if (!picks.length) return null;
            return (
              <Section title="مقاعد قد تناسبك" hint={`في ${t.city} وضمن اهتماماتك.`}>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {picks.map((seat) => {
                    const o = OFFICES.find((x) => x.id === seat.officeId)!;
                    return (
                      <li key={seat.id} className="card flex flex-col p-4">
                        <p className="font-semibold">{seat.title || o.name}</p>
                        <p className="text-[12.5px] text-ink-3">{o.name}</p>
                        <p className="mt-2 flex flex-wrap gap-1.5">{seat.practiceAreas.map((a) => <Chip key={a} tone={t.interests.includes(a) ? "primary" : "neutral"} dot={false}>{AREA_LABEL[a]}</Chip>)}</p>
                        <p className="mt-3 text-[13px] text-ink-2"><span className="num font-bold text-ink">{seat.stipend.toLocaleString("en")}</span> ر.س · <span className="num">{seat.hoursPerWeek}</span> ساعة أسبوعيًا</p>
                        {isReady("/trainee/opportunities") && <Link href="/trainee/opportunities" className="btn btn-secondary btn-sm mt-3 self-start">اعرض الشروط</Link>}
                      </li>
                    );
                  })}
                </ul>
              </Section>
            );
          })()}
        </div>

        <aside className="flex flex-col gap-4">
          <div className="card p-4">
            <div className="flex items-baseline justify-between">
              <p className="font-bold">جاهزيتك</p>
              <Link href="/trainee/readiness" className="text-[13px] font-semibold text-primary">مسار الجاهزية</Link>
            </div>
            <p className="num mt-2 text-[26px] font-bold leading-none">{t.theoretical.progressPct}%<span className="ms-1 text-[13px] font-semibold text-ink-2">من التدريب النظري</span></p>
            <div className="mt-3"><BrickBar done={Math.round(t.theoretical.progressPct / 10)} total={10} /></div>
            {t.theoretical.track !== "none" && <p className="mt-2"><SourceTag source={t.theoretical.track} /></p>}
          </div>
          <div className="card p-4">
            <div className="flex items-baseline justify-between">
              <p className="font-bold">رحلتك إلى الرخصة</p>
              <span className="num text-[13px] text-ink-3">{done}/{passport.length}</span>
            </div>
            <ol className="mt-3 space-y-0">
              {passport.map((r, i) => {
                const ok = r.status === "done";
                return (
                  <li key={r.key} className="relative flex gap-3 pb-3 last:pb-0">
                    {i < passport.length - 1 && <span className={`absolute start-[9px] top-5 h-[calc(100%-12px)] w-px ${ok ? "bg-primary" : "bg-line"}`} aria-hidden="true" />}
                    <span className={`relative z-[1] mt-0.5 grid size-[19px] shrink-0 place-items-center rounded-full text-[10px] font-bold ${ok ? "bg-primary text-white" : r.status === "in_progress" ? "border-2 border-brick bg-surface" : "border border-line bg-surface"}`} aria-hidden="true">{ok ? "✓" : ""}</span>
                    <span className="min-w-0 text-[13px]">
                      <span className={`block ${ok ? "font-semibold" : "text-ink-2"}`}>{r.title}</span>
                      {i === passport.findIndex((x) => x.status !== "done") && <span className="text-[12px] text-ink-3">{r.detail}</span>}
                    </span>
                  </li>
                );
              })}
            </ol>
            {isReady("/trainee/licence") && <Link href="/trainee/licence" className="btn btn-quiet btn-sm mt-2">التفاصيل</Link>}
          </div>
        </aside>
      </div>
    </div>
  );
}
