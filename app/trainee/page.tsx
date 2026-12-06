"use client";
import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { OFFICES, PLANS, SUPERVISORS } from "@/lib/data/seed";
import { REPORT_DUE_DAY, REPORT_STATUS_LABEL, SPECIALIZATION_PICK_MONTH, TASK_STATUS_LABEL, YEAR_LABEL, YEAR_ONE_MONTHS, addMonths, dateLabel, monthKey, monthLabel, planProgress, trainingMonth, trainingYear, AREA_LABEL } from "@/lib/domain/rules";
import { passportFor } from "@/lib/passport";
import { CoverageList } from "@/components/coverage";
import type { Trainee } from "@/lib/domain/types";
import { BrickBar, Chip, REPORT_TONE, Section, SourceTag, Explain } from "@/components/ui";
import { isReady } from "@/components/shell/nav";

export default function TraineeHome() {
  const account = useAccount()!;
  const trainees = useStore((s) => s.trainees);
  const t = trainees.find((x) => x.id === account.refId)!;
  if (t.stage === "graduate") return <GraduateHome t={t} />;
  return <TrainingHome t={t} />;
}

function TrainingHome({ t }: { t: Trainee }) {
  const { reports, tasks, placements } = useStore();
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

  return (
    <div>
      <p className="flex flex-wrap items-center gap-2 text-ink-2">مرحبًا {t.name.split(" ")[0]} <Chip tone="primary">{YEAR_LABEL[year]} · الشهر <span className="num">{month}</span></Chip></p>
      <h1 className="text-[24px] font-bold sm:text-[28px]">خطوتك التالية</h1>

      <div className="card mt-4 overflow-hidden">
        <div className="h-1 bg-brick" aria-hidden="true" />
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            {reportSent ? (
              <>
                <Chip tone={REPORT_TONE[openReport!.status]}>{REPORT_STATUS_LABEL[openReport!.status]}</Chip>
                <p className="mt-2 text-[20px] font-bold">{openReport!.status === "approved" ? `اعتمد ${supervisor?.name} تقرير ${monthLabel(openMonth)}` : `أُرسل تقرير ${monthLabel(openMonth)}`}</p>
                <p className="text-ink-2">{openReport!.status === "approved" ? "احتُسبت المهام والجلسات المؤكدة في خطتك. خطوتك التالية: مهام هذا الشهر أدناه." : `بانتظار اعتماد المشرف ${supervisor?.name}. ستصلك النتيجة هنا.`}</p>
              </>
            ) : returned ? (
              <>
                <Chip tone="warn">{REPORT_STATUS_LABEL.returned}</Chip>
                <p className="mt-2 text-[20px] font-bold">عدّل تقرير {monthLabel(openMonth)} وأعد إرساله</p>
                <p className="text-ink-2">ملاحظة المشرف: «{openReport!.reviewNote}»</p>
              </>
            ) : (
              <>
                <p className="text-[20px] font-bold">ارفع تقرير {monthLabel(openMonth)}</p>
                <p className="text-ink-2">{daysLeft === 0 ? "موعده اليوم. " : daysLeft === 1 ? "تبقّى يوم واحد. " : daysLeft === 2 ? "تبقّى يومان. " : `تبقّى ${daysLeft} أيام. `}ثلاث خطوات قصيرة: المهام، والجلسات، ثم الإرسال.</p>
              </>
            )}
          </div>
          {!reportSent && isReady("/trainee/report") && (
            <Link href="/trainee/report" className="btn btn-primary">{returned ? "عدّل التقرير" : openReport ? "أكمل التقرير" : "ابدأ التقرير"} <ArrowLeft size={18} aria-hidden="true" /></Link>
          )}
        </div>
      </div>

      <Section title="رحلتك إلى الرخصة" hint="كل متطلب مكتمل حجر في البناء."
        action={isReady("/trainee/licence") ? <Link href="/trainee/licence" className="btn btn-quiet">التفاصيل</Link> : undefined}>
        <div className="card p-5">
          <div className="flex items-baseline justify-between">
            <p className="num text-[28px] font-bold">{done} <span className="text-[16px] font-semibold text-ink-2">من {passport.length} متطلبات</span></p>
            <Explain term="جواز الرخصة">قائمة بكل ما تحتاجه لطلب رخصة المحاماة، مع مصدر كل متطلب وحالته. عند اكتمالها تقدّم الطلب من هنا.</Explain>
          </div>
          <div className="mt-4"><BrickBar done={done} total={passport.length} courses={2} /></div>
          <ul className="mt-5 grid gap-2 sm:grid-cols-2">
            {passport.filter((p) => p.status !== "done").map((p) => (
              <li key={p.key} className="flex items-center justify-between gap-3 rounded-ui bg-bg px-3 py-2">
                <span><span className="block font-semibold">{p.title}</span><SourceTag source={p.source} /></span>
                <Chip tone={p.status === "in_progress" ? "warn" : "risk"}>{p.detail}</Chip>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section title="مهامك" hint={`من خطة: ${plan?.title ?? "—"}`}>
        <ul className="card divide-y divide-line">
          {monthTasks.map((k) => {
            const item = plan?.items.find((i) => i.id === k.planItemId);
            return (
              <li key={k.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <span>
                  <span className="block font-semibold">{k.title}</span>
                  <span className="text-[13px] text-ink-3">يُحتسب في: {item?.title} · الموعد {dateLabel(k.due)}</span>
                </span>
                <Chip tone={k.status === "assigned" ? "info" : "ok"}>{TASK_STATUS_LABEL[k.status]}</Chip>
              </li>
            );
          })}
        </ul>
      </Section>

      {year === 1 && plan && office && (
        <section id="coverage" className="mt-8 scroll-mt-24">
          <div className="mb-3">
            <h2 className="text-[18px] font-bold">التأسيس الشامل: كل أنواع القضايا عمليًا</h2>
            <p className="text-[14px] text-ink-2">تشترط الهيئة في السنة الأولى أن تحضر كل أنواع القضايا في الخطة. ما لا يتعامل معه مكتبك تحضره بتدريب تكميلي لدى مكتب آخر تسنده الهيئة.</p>
          </div>
          <CoverageList t={t} plan={plan} office={office} placements={placements} tasks={tasks} reports={reports} />
          <p className="mt-2 text-[13px] text-ink-3">المصدر: بُنيان (الخطة والتكليف) وناجز (الجلسات).</p>
        </section>
      )}

      <Section title={year === 1 ? "تخصص السنة الثانية" : `تخصصك: ${t.specialization ? AREA_LABEL[t.specialization] : "لم يُختر"}`}
        hint={year === 1 ? `تبدأ السنة الثانية بعد الشهر ${YEAR_ONE_MONTHS}. تتعمق فيها في نوع واحد من القضايا.` : "بنود السنة الثانية تُحتسب في تخصصك."}>
        <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
          <p>{t.specialization ? <>اخترت <b>{AREA_LABEL[t.specialization]}</b>. {year === 1 ? "يبدأ مسارك المتخصص مع السنة الثانية." : "قضاياك ومرافعاتك ومذكراتك هذه السنة في هذا المجال."}</>
            : month >= SPECIALIZATION_PICK_MONTH ? "حان وقت اختيار تخصص سنتك الثانية بعد أن رأيت كل أنواع القضايا." : `يُتاح الاختيار من الشهر ${SPECIALIZATION_PICK_MONTH}.`}</p>
          {!t.specialization && month >= SPECIALIZATION_PICK_MONTH && isReady("/trainee/profile") && <Link href="/trainee/profile#specialization" className="btn btn-secondary">اختر التخصص</Link>}
        </div>
      </Section>

      <Section title="تقدّم الخطة" hint={`${YEAR_LABEL[year]} · الشهر ${month} من 24`}>
        <ul className="card divide-y divide-line">
          {progress.filter(({ item }) => !item.year || item.year === year).map(({ item, done: d, pct }) => (
            <li key={item.id} className="grid grid-cols-[1fr_auto] items-center gap-3 p-4">
              <span className="font-semibold">{item.title}{item.specialization && t.specialization ? ` (${AREA_LABEL[t.specialization]})` : ""}</span>
              <span className="num text-[14px] text-ink-2">{d} / {item.requiredCount} {item.unit}</span>
              <span className="col-span-2 h-1.5 overflow-hidden rounded-full bg-line-soft"><span className="block h-full bg-primary" style={{ width: `${pct}%` }} /></span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[13px] text-ink-3">الخطة {plan?.basis}. اعتمدتها {plan?.approvedBy}.</p>
      </Section>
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
      <p className="text-ink-2">مرحبًا {t.name.split(" ")[0]}</p>
      <h1 className="text-[24px] font-bold sm:text-[28px]">خطوتك التالية</h1>

      <div className="card mt-4 overflow-hidden">
        <div className="h-1 bg-brick" aria-hidden="true" />
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            {result !== undefined ? (
              <>
                <p className="text-[20px] font-bold">{matchedOffice ? `تمت مطابقتك مع ${matchedOffice.name}` : "لم تتم مطابقتك في هذه الدورة"}</p>
                <p className="text-ink-2">{matchedOffice ? "سيتواصل معك المكتب لتوقيع العقد في قوى بالشروط المعلنة نفسها." : "يبقى ملفك ظاهرًا في السجل، وتُفتح الدورة التالية بعد ثلاثة أشهر."}</p>
              </>
            ) : ranks.length ? (
              <>
                <p className="text-[20px] font-bold">قائمة ترتيبك محفوظة: <span className="num">{ranks.length}</span> مقاعد</p>
                <p className="text-ink-2">تُعلن نتائج {round.title} بعد {dateLabel(round.closesAt)}. يمكنك تعديل الترتيب حتى ذلك الحين.</p>
              </>
            ) : (
              <>
                <p className="text-[20px] font-bold">رتّب المقاعد في دورة المطابقة</p>
                <p className="text-ink-2">{round ? `يُغلق الترتيب في ${dateLabel(round.closesAt)}.` : ""} اختر المقاعد التي تناسبك ورتّبها بحسب رغبتك.</p>
              </>
            )}
          </div>
          {isReady("/trainee/opportunities") && <Link href="/trainee/opportunities" className="btn btn-primary">{result !== undefined ? "التفاصيل" : ranks.length ? "راجع ترتيبك" : "تصفّح المقاعد"} <ArrowLeft size={18} aria-hidden="true" /></Link>}
        </div>
      </div>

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
