"use client";

import { Suspense, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button, ButtonLink, DocRef, EvidenceChip, Field, NumberValue, Sheet, Skeleton } from "@/components/ui";
import { eventLabels, ordered } from "@/components/journey/events";
import { CasePage, casePath } from "@/components/journey/shell";
import { analyzeCase, RULES, triageComplaint } from "@/lib/engine";
import { usePlatformStore } from "@/lib/platform-store";
import type { CaseFile, Complaint, ComplaintCategory, TriageResult } from "@/lib/types";

const labels: Record<ComplaintCategory, string> = {
  wage_return: "طلب إرجاع جزء من الأجر", wage_unpaid_late: "نقص الأجر أو تأخره", hours: "ساعات العمل",
  supervision: "الخطة والإشراف", registration: "القيد", conduct: "التعامل في المكتب", other: "موضوع آخر",
};
const steps = ["ما موضوع الشكوى؟", "أي الوقائع تريد مشاركتها؟", "صف ما حدث", "من يمكنه رؤية اسمك؟", "راجع قبل الإرسال"];
const officeUnspecified = "off-unspecified";

function TriageHint({ result }: { result: TriageResult }) {
  return <aside className="grid gap-2 border border-rule bg-paper p-3" aria-label="مراجعة اكتمال الشكوى">
    <p aria-live="polite" aria-atomic="true">اكتمال الشكوى <NumberValue value={result.completeness} />٪</p>
    <p className="text-sm text-ink-2">مصدر الرقم — وصفك والوقائع المرفقة. يمكنك الإرسال بالبيانات المتاحة.</p>
    {result.missingAr.length > 0 && <><strong>ما قد يساعد فريق المراجعة</strong>
      <ul className="list-disc space-y-1 ps-5">{result.missingAr.map((hint) => <li key={hint}>{hint}</li>)}</ul></>}
  </aside>;
}

function Composer({ c }: { c: CaseFile }) {
  const query = useSearchParams();
  const [now] = useState(() => new Date());
  const [initialIds] = useState(() => {
    const findings = analyzeCase(c, now).findings;
    const requestedPayday = query.get("category") === "wage_unpaid_late";
    return [...new Set(findings.filter((f) => !requestedPayday || f.code.startsWith("PAY_")).flatMap((f) => f.eventIds))];
  });
  const base = { caseId: c.id, officeId: c.officeId ?? officeUnspecified, traineeAlias: c.traineeAlias };
  const [ids, setIds] = useState(initialIds);
  const [category, setCategory] = useState<ComplaintCategory>(() => query.get("category") === "wage_unpaid_late" ?
    "wage_unpaid_late" : triageComplaint({
      ...base, id: "", anonymousToOffice: true, category: "other", narrativeAr: "", eventIds: initialIds,
      createdAt: now.toISOString(), status: "draft", reviews: [],
    }, c, now).suggestedCategory);
  const [narrative, setNarrative] = useState("");
  const [anonymous, setAnonymous] = useState(true);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState<string>();
  const heading = useRef<HTMLHeadingElement>(null);
  const saving = useRef(false);
  const facts = ordered(c);
  const draft: Complaint = {
    ...base, id: "", category, anonymousToOffice: anonymous, narrativeAr: narrative.trim(), eventIds: ids,
    createdAt: now.toISOString(), status: "draft", reviews: [],
  };
  const triage = triageComplaint(draft, c, now);

  function go(next: number) {
    setError("");
    setStep(next);
    heading.current?.focus();
  }

  function submit() {
    if (saving.current) return;
    saving.current = true;
    const result = usePlatformStore.getState().submitComplaint({
      ...base, category, anonymousToOffice: anonymous, narrativeAr: narrative.trim(), eventIds: ids,
    }, triage);
    if (result.ok && result.id) {
      setSubmitted(result.id);
      heading.current?.focus();
    } else {
      saving.current = false;
      setError(result.ok ? "تعذّر عرض رقم الشكوى." : result.errorAr);
    }
  }

  if (submitted) return <Sheet className="grid gap-3">
    <h2 ref={heading} tabIndex={-1} className="display text-3xl">سُجّلت الشكوى للمراجعة</h2>
    <p role="status"><DocRef label="رقم الشكوى" index={submitted} /></p>
    <p>سيقرأها فريق بشري خلال <NumberValue value={RULES.FIRST_REVIEW_SLA_DAYS} /> أيام. بقيت الشكوى داخل المنصة التجريبية.</p>
    <ButtonLink className="justify-self-start" href={casePath(c.id)}>العودة إلى سجل الوقائع</ButtonLink>
  </Sheet>;

  return <Sheet className="grid gap-4">
    <p className="text-sm text-ink-2">الخطوة <NumberValue value={step + 1} /> من <NumberValue value={steps.length} /></p>
    <h2 ref={heading} tabIndex={-1} className="display text-3xl">{steps[step]}</h2>
    <form className="grid gap-4" onSubmit={(e) => {
      e.preventDefault();
      if (step === steps.length - 1) submit();
      else if (step !== 2 || narrative.trim()) go(step + 1);
    }}>
      {step === 0 && <fieldset className="grid gap-1 max-w-xl">
        <legend className="sr-only">موضوع الشكوى</legend>
        {(Object.entries(labels) as [ComplaintCategory, string][]).map(([key, label]) =>
          <label key={key} className="flex min-h-11 items-center gap-3 border-b border-rule px-2">
            <input name="complaint-category" type="radio" checked={category === key} onChange={() => setCategory(key)} /> {label}
          </label>)}
      </fieldset>}
      {step === 1 && <>
        <p>اخترنا الوقائع المرتبطة بملاحظات الملف. يمكنك تغيير الاختيار أو المتابعة من دون وقائع.</p>
        {facts.length ? <fieldset className="grid max-h-96 gap-1 overflow-auto border border-rule p-2">
          <legend className="sr-only">وقائع الشكوى</legend>
          {facts.map((e) => <label key={e.id} className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 border-b border-rule px-2 last:border-b-0">
            <input type="checkbox" checked={ids.includes(e.id)} onChange={(event) => {
              const checked = event.target.checked;
              setIds((old) => checked ? [...old, e.id] : old.filter((id) => id !== e.id));
            }} />
            <span>{eventLabels[e.kind]} <bdi dir="ltr">{e.date}</bdi></span><DocRef index={e.id} /><EvidenceChip level={e.source.evidence} />
          </label>)}
        </fieldset> : <p className="text-ink-2">لا توجد وقائع في هذا الملف. يمكنك وصف ما حدث في الخطوة التالية.</p>}
      </>}
      {step === 2 && <>
        <Field id="complaint-narrative" label="وصف مختصر لما حدث" hint="يمكنك البدء بما تتذكره، مثل التوقيت وما طُلب منك. استخدم بيانات افتراضية للعرض.">{(attrs) =>
          <textarea {...attrs} className="field-input" rows={5} maxLength={2500} required value={narrative} onChange={(e) => setNarrative(e.target.value)} />}</Field>
        <TriageHint result={triage} />
      </>}
      {step === 3 && <div className="grid gap-2">
        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} aria-describedby="office-visibility" />
          لا يظهر اسمي للمكتب
        </label>
        <p id="office-visibility" className="text-ink-2">{anonymous ? "يمكن لفريق المراجعة الاطلاع على بيانات الشكوى. يُحجب اسمك عن المكتب." : "يمكن للمكتب رؤية الاسم المستعار في هذا العرض إذا عُرضت عليه الشكوى."}</p>
      </div>}
      {step === 4 && <>
        <dl className="grid gap-2">
          <dt className="font-semibold">الموضوع</dt><dd>{labels[category]}</dd>
          <dt className="font-semibold">الوقائع المرفقة</dt>
          <dd>{ids.length ? <ul className="flex flex-wrap gap-x-3 gap-y-1">{ids.map((id) => <li key={id}><DocRef index={id} /></li>)}</ul> : "لم تُرفق وقائع"}</dd>
          <dt className="font-semibold">الوصف</dt><dd className="whitespace-pre-wrap break-words">{narrative}</dd>
          <dt className="font-semibold">الاسم أمام المكتب</dt><dd>{anonymous ? "محجوب" : "ظاهر بالاسم المستعار"}</dd>
        </dl>
        <TriageHint result={triage} />
        <p>سيقرأ الشكوى فريق المراجعة البشري في «إنصاف». لن يُرسل شيء لأي جهة دون قرارك.</p>
      </>}
      {error && <p role="alert" className="text-zone-red">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={step === 2 && !narrative.trim()}>{step === steps.length - 1 ? "إرسال للمراجعة" : "متابعة"}</Button>
        {step > 0 && <Button variant="text" onClick={() => go(step - 1)}>رجوع</Button>}
        {step === 0 && <ButtonLink href={casePath(c.id)}>العودة إلى سجل الوقائع</ButtonLink>}
      </div>
    </form>
  </Sheet>;
}

export default function ComplaintPage() {
  return <CasePage title="إعداد شكوى" quickExit>{(c) => <Suspense fallback={<Skeleton />}><Composer key={c.id} c={c} /></Suspense>}</CasePage>;
}
