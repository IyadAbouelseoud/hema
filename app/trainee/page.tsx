"use client";
import Link from "next/link";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { OFFICES, PLANS, SUPERVISORS } from "@/lib/data/seed";
import { REPORT_DUE_DAY, addMonths, licencePassport, monthKey, monthLabel, planGaps, planProgress, AREA_LABEL } from "@/lib/domain/rules";
import { BrickBar, Chip, Section, SourceTag, Explain } from "@/components/ui";
import { isReady } from "@/components/shell/nav";

export default function TraineeHome() {
  const account = useAccount()!;
  const { trainees, reports, tasks } = useStore();
  const t = trainees.find((x) => x.id === account.refId)!;
  const now = appNow();
  const office = OFFICES.find((o) => o.id === t.officeId);
  const supervisor = SUPERVISORS.find((s) => s.id === t.supervisorId);
  const plan = PLANS.find((p) => p.id === t.planId);
  const mine = reports.filter((r) => r.traineeId === t.id);

  const openMonth = addMonths(monthKey(now), -1);
  const openReport = mine.find((r) => r.month === openMonth);
  const daysLeft = Math.max(0, REPORT_DUE_DAY - now.getUTCDate());
  const passport = licencePassport(t, { reports: mine, now, contractInQiwa: true, gosiActive: true, criminalRecordDone: true });
  const done = passport.filter((p) => p.status === "done").length;
  const progress = plan ? planProgress(plan, tasks.filter((k) => k.traineeId === t.id), mine) : [];
  const gaps = plan && office ? planGaps(plan, office) : [];
  const monthTasks = tasks.filter((k) => k.traineeId === t.id && (k.month === openMonth || k.status === "assigned"));

  const reportSent = openReport && openReport.status !== "draft";

  return (
    <div>
      <p className="text-ink-2">مرحبًا {t.name.split(" ")[0]}</p>
      <h1 className="text-[24px] font-bold sm:text-[28px]">خطوتك التالية</h1>

      <div className="card mt-4 overflow-hidden">
        <div className="h-1 bg-brick" aria-hidden="true" />
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            {reportSent ? (
              <>
                <p className="text-[20px] font-bold">أُرسل تقرير {monthLabel(openMonth)}</p>
                <p className="text-ink-2">بانتظار اعتماد المشرف {supervisor?.name}. ستصلك النتيجة هنا.</p>
              </>
            ) : (
              <>
                <p className="text-[20px] font-bold">ارفع تقرير {monthLabel(openMonth)}</p>
                <p className="text-ink-2">{daysLeft === 0 ? "موعده اليوم. " : daysLeft === 1 ? "تبقّى يوم واحد. " : daysLeft === 2 ? "تبقّى يومان. " : `تبقّى ${daysLeft} أيام. `}ثلاث خطوات قصيرة: المهام، والجلسات، ثم الإرسال.</p>
              </>
            )}
          </div>
          {!reportSent && isReady("/trainee/report") && (
            <Link href="/trainee/report" className="btn btn-primary">ابدأ التقرير <ArrowLeft size={18} aria-hidden="true" /></Link>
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
                  <span className="text-[13px] text-ink-3">بند الخطة: {item?.title} · الموعد <span className="num" dir="ltr">{k.due}</span></span>
                </span>
                <Chip tone={k.status === "assigned" ? "info" : "ok"}>{k.status === "assigned" ? "مسندة" : "منجزة"}</Chip>
              </li>
            );
          })}
        </ul>
      </Section>

      {gaps.length > 0 && (
        <Section title="بنود لا يغطيها مكتبك" hint="ادرس المادة المعتمدة، وتُحتسب في خطتك بعد مراجعة المشرف.">
          <div className="card flex items-start gap-3 border-warn/30 bg-warn-wash p-4">
            <AlertCircle size={20} className="mt-0.5 shrink-0 text-warn" aria-hidden="true" />
            <p>مكتب {office?.name} لا يتعامل مع: {gaps.map((g) => g.caseType && AREA_LABEL[g.caseType]).join("، ")}. ستظهر لك المواد المقترحة في التقرير الشهري.</p>
          </div>
        </Section>
      )}

      <Section title="تقدّم الخطة">
        <ul className="card divide-y divide-line">
          {progress.map(({ item, done: d, pct }) => (
            <li key={item.id} className="grid grid-cols-[1fr_auto] items-center gap-3 p-4">
              <span className="font-semibold">{item.title}</span>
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
