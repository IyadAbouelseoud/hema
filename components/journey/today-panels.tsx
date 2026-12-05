"use client";

import { useState } from "react";
import { Button, ButtonLink, Clause, Field, Icon, LedgerTable, NumberValue, Sheet, SimBadge } from "@/components/ui";
import { isoWeek, RULES, weeklyHours } from "@/lib/engine";
import { LEGAL_DISCLAIMER_AR } from "@/lib/legal/refs";
import { tipFor } from "@/lib/legal/tips";
import { useCaseStore } from "@/lib/store";
import type { CaseFile, PayStatus } from "@/lib/types";
import { confirmed, LtrText, payLabels, statement } from "./events";
import { casePath, monthName } from "./shell";

export function Payday({ c, today }: { c: CaseFile; today: string }) {
  const [status, setStatus] = useState<PayStatus>();
  const [partial, setPartial] = useState("");
  const [late, setLate] = useState("");
  const due = c.expectedPayday;
  const currentMonth = today.slice(0, 7);
  const previous = new Date(`${currentMonth}-01T12:00:00Z`);
  previous.setUTCDate(0);
  const month = due && Number(today.slice(8, 10)) >= due ? currentMonth : previous.toISOString().slice(0, 7);
  const event = confirmed(c).findLast((e) => e.payday?.month === month);
  const declaration = event?.payday;
  const path = casePath(c.id);

  function save() {
    if (!status || (status === "partial" && Number(partial) <= 0)) return;
    useCaseStore.getState().declarePayday(c.id, {
      id: event?.id ?? `pay-${month}`, kind: "payday_confirmation", date: today, month,
      payday: { month, status, expectedAmount: c.contractWage,
        receivedAmount: status === "received" ? c.contractWage : status === "not_received" ? 0 : status === "partial" ? Number(partial) : undefined,
        daysLate: late && status === "late" ? Number(late) : undefined },
      source: statement("payday_declaration"), confirmedByUser: true,
    });
    setStatus(undefined);
  }

  return <Sheet id="payday" className="grid gap-3">
    <Clause index={2}>إقرار استلام الراتب</Clause>
    {due && month >= c.contractDate.slice(0, 7) ? <>
      <div><SimBadge body="وزارة الموارد البشرية والتنمية الاجتماعية (مدد)" /></div>
      <p className="text-lg font-medium">هل وصل راتب {monthName(month)}؟</p>
      <p role="status">حالة الإقرار: {declaration ? payLabels[declaration.status] : "لم يُؤكَّد"}</p>
      {!status ? <div className="flex flex-wrap gap-2">
        {(Object.entries(payLabels) as [PayStatus, string][]).map(([key, label]) =>
          <Button variant="secondary" key={key} onClick={() => { setPartial(""); setLate(""); setStatus(key); }}>{label}</Button>)}
      </div> : <form className="grid max-w-sm gap-3" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <p>راجع قبل التأكيد · {payLabels[status]}</p>
        {status === "partial" && <Field id="partial-pay" label="المبلغ الذي وصلك">{(attrs) =>
          <input {...attrs} className="field-input" dir="ltr" type="number" min="0.01" step="0.01" required value={partial} onChange={(e) => setPartial(e.target.value)} />}</Field>}
        {status === "late" && <Field id="late-days" label="عدد أيام التأخر (اختياري)">{(attrs) =>
          <input {...attrs} className="field-input" dir="ltr" type="number" min="1" step="1" value={late} onChange={(e) => setLate(e.target.value)} />}</Field>}
        <div className="flex gap-2"><Button type="submit">تأكيد الإقرار</Button><Button variant="text" onClick={() => setStatus(undefined)}>رجوع</Button></div>
      </form>}
      <div className="flex flex-wrap gap-2">
        <ButtonLink href={`${path}?returnMonth=${month}`}>استلمته، لكن طُلب مني إرجاع جزء</ButtonLink>
        {declaration && declaration.status !== "received" && <ButtonLink href={`${path}/complaint?category=wage_unpaid_late`}>نجهّز لك ملفًا بالوقائع؟</ButtonLink>}
      </div>
    </> : <p className="text-ink-2">لم يُؤكَّد {due ? "· سيظهر الإقرار عند حلول موعد الراتب." : "· لم يُضف موعد للراتب في الملف."}</p>}
  </Sheet>;
}

export function Progress({ c, today }: { c: CaseFile; today: string }) {
  const [month, setMonth] = useState(false);
  const events = confirmed(c);
  const week = isoWeek(today);
  const selected = events.filter((e) => month ? e.date.startsWith(today.slice(0, 7)) : isoWeek(e.date) === week);
  const weeks = weeklyHours(selected);
  const hours = weeks.reduce((sum, row) => sum + row.hours, 0);
  const reports = selected.flatMap((e) => e.report ? [e.report] : []);
  const covered = new Set(selected.flatMap((e) => e.report?.inPlan && e.report.planItem ? [e.report.planItem] :
    e.task?.inPlan && e.task.planItem ? [e.task.planItem] : []));
  const progressMax = Math.max(hours, RULES.WEEKLY_HOURS_LIMIT * 1.125);
  return <Sheet className="grid gap-3">
    <Clause index={3}>تقدّم التدريب</Clause>
    <div className="flex gap-2" role="group" aria-label="الفترة">
      <Button variant="secondary" className="aria-pressed:bg-green-wash" aria-pressed={!month} onClick={() => setMonth(false)}>الأسبوع</Button>
      <Button variant="secondary" className="aria-pressed:bg-green-wash" aria-pressed={month} onClick={() => setMonth(true)}>الشهر</Button>
    </div>
    {!month && <>
      <div role="progressbar" aria-label="ساعات الأسبوع المسجّلة" aria-valuenow={hours} aria-valuemax={progressMax}
        className="relative my-2 h-3 border border-rule bg-paper">
        <span className="absolute inset-y-0 start-0 bg-diwan" style={{ width: `${hours / progressMax * 100}%` }} />
        {[RULES.WEEKLY_HOURS_MIN, RULES.WEEKLY_HOURS_LIMIT].map((v) =>
          <span key={v} aria-hidden="true" className="absolute -inset-y-1 w-0.5 border border-ink bg-sheet" style={{ insetInlineStart: `${v / progressMax * 100}%` }} />)}
      </div>
      <p className="text-sm text-ink-2">الحد الأدنى <NumberValue value={RULES.WEEKLY_HOURS_MIN} /> ساعة · الحد الأعلى <NumberValue value={RULES.WEEKLY_HOURS_LIMIT} /> ساعة</p>
      <details className="text-sm"><summary className="w-fit cursor-pointer py-2 text-diwan underline">مصدر الرقم</summary><p>مراجع ساعات التدريب الأسبوعية · {LEGAL_DISCLAIMER_AR}</p></details>
    </>}
    <LedgerTable caption="تقدّم التدريب">
      <tbody>
        <tr><th scope="row">الساعات المسجّلة</th><td><NumberValue value={hours} /></td><td>سجل الحضور والساعات</td></tr>
        <tr><th scope="row">بنود الخطة المغطاة</th><td className="whitespace-nowrap"><NumberValue value={c.trainingPlan.filter((item) => covered.has(item)).length} /> من <NumberValue value={c.trainingPlan.length} /></td><td>الخطة وسجل التدريب</td></tr>
        <tr><th scope="row">معتمدة / بانتظار الاعتماد</th><td className="whitespace-nowrap"><NumberValue value={reports.filter((r) => r.signoff.status === "approved").length} /> / <NumberValue value={reports.filter((r) => r.signoff.status === "pending").length} /></td><td>التقارير اليومية</td></tr>
      </tbody>
    </LedgerTable>
  </Sheet>;
}

export function Rights({ c, today }: { c: CaseFile; today: string }) {
  const tip = tipFor(today);
  const enabled = useCaseStore((s) => s.rightsEnabled);
  const dismissed = useCaseStore((s) => s.dismissedTipDate);
  const href = tip.id === "tip-silence" ? "#payday" : tip.id === "tip-plan" ? "#attendance" : casePath(c.id);
  return <>
    {enabled && dismissed !== today && <Sheet className="grid gap-2">
      <h2 className="display flex items-center gap-2 text-2xl"><Icon name="info" />تذكير اليوم</h2>
      <p><LtrText text={tip.textAr.replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))} /></p>
      {tip.legalRefId && <p className="text-sm text-ink-2">{LEGAL_DISCLAIMER_AR}</p>}
      <div className="flex flex-wrap gap-2">
        <ButtonLink href={href}>{tip.actionAr ?? "راجع سجل الوقائع"}</ButtonLink>
        <Button variant="text" onClick={() => useCaseStore.getState().dismissTip(today)}>إخفاء لهذا اليوم</Button>
      </div>
    </Sheet>}
    <details className="text-ink-2">
      <summary className="w-fit cursor-pointer py-2">إعدادات التذكير</summary>
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" checked={enabled} onChange={(e) => useCaseStore.getState().setRightsEnabled(e.target.checked)} /> عرض تذكير اليوم
      </label>
    </details>
  </>;
}
