"use client";

import { ButtonLink, Clause, EmptyState, LedgerTable, Money, NumberValue, SeverityTag, Sheet } from "@/components/ui";
import { confirmed, FactSource, LtrText, payLabels } from "@/components/journey/events";
import { CasePage, casePath, monthName } from "@/components/journey/shell";
import { analyzeCase } from "@/lib/engine";
import { LEGAL_DISCLAIMER_AR, LEGAL_REFS } from "@/lib/legal/refs";
import type { CaseFile, Figure, Finding } from "@/lib/types";

function FigureSource({ c, figure, fallback }: { c: CaseFile; figure: Figure; fallback: string }) {
  return <details className="mt-1 text-sm text-ink-2">
    <summary className="min-h-11 w-fit cursor-pointer py-2 text-diwan underline">مصدر الرقم</summary>
    {figure.sources.length ? <ul className="grid gap-2">
      {figure.sources.map((s) => <li key={s.eventId}><FactSource c={c} id={s.eventId} evidence={s.evidence} /></li>)}
    </ul> : <p>{fallback}</p>}
  </details>;
}

function FindingRow({ finding, c }: { finding: Finding; c: CaseFile }) {
  return <li className="grid gap-2 border-b border-rule py-3 last:border-b-0">
    <div className="flex flex-wrap items-center gap-2">
      <SeverityTag severity={finding.severity} />
      {finding.month && <bdi dir="ltr" className="text-sm text-ink-2">{finding.month}</bdi>}
    </div>
    {finding.code === "HOURS_BELOW_MIN" ? <>
      <strong>أسبوع دون الحد الأدنى للتدريب</strong>
      <p>راجع سجل حضورك مع المشرف لحفظ الساعات التي تدربت فيها.</p>
    </> : <p><LtrText text={finding.message} /></p>}
    {(finding.eventIds.length > 0 || finding.code === "REGISTRATION_DELAY") && <details>
      <summary className="w-fit cursor-pointer py-2 text-sm text-diwan underline">مصدر الملاحظة</summary>
      {finding.eventIds.length ? <ul className="grid gap-2">{finding.eventIds.map((id) => <li key={id}><FactSource c={c} id={id} /></li>)}</ul> :
        <p>تاريخ التعاقد <bdi dir="ltr">{c.contractDate}</bdi> · تاريخ القيد <bdi dir="ltr">{c.registrationDate}</bdi></p>}
    </details>}
    {finding.legalRefIds.length > 0 && <details>
      <summary className="w-fit cursor-pointer py-2 text-sm text-diwan underline">المراجع</summary>
      <ul className="grid gap-2">
        {finding.legalRefIds.flatMap((id) => {
          const ref = LEGAL_REFS[id];
          if (!ref) return [];
          return [<li key={id}>
            <a href={ref.url} className="text-diwan underline"><LtrText text={`${ref.law} · ${ref.article}`} /></a>
            <p><LtrText text={ref.quoteAr} /></p>
            <p className="text-sm text-ink-2">{LEGAL_DISCLAIMER_AR}</p>
          </li>];
        })}
      </ul>
    </details>}
  </li>;
}

function Result({ c }: { c: CaseFile }) {
  const analysis = analyzeCase(c);
  const events = confirmed(c);
  const paydayMonths = [...new Set([
    ...analysis.months.map((l) => l.month),
    ...events.flatMap((e) => e.payday ? [e.payday.month] : []),
  ])].sort().reverse();
  return <>
    <div className="flex flex-wrap gap-2">
      <ButtonLink variant="primary" href={`${casePath(c.id)}/file`}>افتح ملف الوقائع</ButtonLink>
      <ButtonLink href={`${casePath(c.id)}/complaint`}>إعداد شكوى</ButtonLink>
    </div>
    <Sheet className="grid gap-4">
      <Clause index={1}>سجل الأجر</Clause>
      <p>الأجر المتفق عليه <Money amount={c.contractWage} currency /> · <span className="text-sm text-ink-2">مصدر الرقم — بيانات العقد في الملف.</span></p>
      {!paydayMonths.length && <EmptyState title="لم تظهر أشهر في سجل الأجر" action={<ButtonLink href={casePath(c.id)}>أضف واقعة من السجل</ButtonLink>} />}
      {paydayMonths.map((month) => {
        const ledger = analysis.months.find((l) => l.month === month);
        const declaration = events.findLast((e) => e.payday?.month === month);
        return <section key={month} className="border-t border-rule pt-3" aria-label={monthName(month)}>
          <h3 className="display text-2xl">{monthName(month)} <bdi dir="ltr">{month.slice(0, 4)}</bdi></h3>
          <p>إقرار الاستلام: {declaration?.payday ? payLabels[declaration.payday.status] : "لم يُؤكَّد"}</p>
          {ledger && <LedgerTable caption={`أرقام الأجر لشهر ${monthName(month)}`}>
            <thead><tr><th scope="col">البند</th><th scope="col">المبلغ بالريال</th></tr></thead>
            <tbody>{ledger.figures.map((f, index) =>
              <tr key={f.label} className={f.label === "المتبقي (موثّق)" ? "ledger-total font-semibold" : undefined}>
                <th scope="row" className="w-1/2">{f.label}</th>
                <td>
                  <Money amount={f.value} />
                  <FigureSource c={c} figure={f} fallback={index === 0 ? "بيان التأمينات في بيانات الملف" : "سجل الوقائع المؤكدة لهذا الشهر"} />
                </td>
              </tr>)}</tbody>
          </LedgerTable>}
        </section>;
      })}
    </Sheet>
    <Sheet className="grid gap-3">
      <Clause index={2}>ملاحظات ملف التدريب</Clause>
      {analysis.supervisionGapPct !== null && <p>المهام خارج الخطة <NumberValue value={analysis.supervisionGapPct} />٪ · <span className="text-sm text-ink-2">مصدر الرقم — سجل المهام المؤكدة.</span></p>}
      <ul>{analysis.findings.map((f, i) => <FindingRow key={`${f.code}-${i}`} c={c} finding={f} />)}</ul>
    </Sheet>
  </>;
}

export default function ResultPage() {
  return <CasePage title="نتائج ملف الوقائع">{(c) => <Result c={c} />}</CasePage>;
}
