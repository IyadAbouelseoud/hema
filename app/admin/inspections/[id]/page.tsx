"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useId, useState } from "react";
import type { Attachment, DecisionOutcome, Inspection } from "@/lib/types";
import { Button, Clause, DocRef, DualDate, EmptyState, Field, Icon, ZoneBadge } from "@/components/ui";
import { INSPECTION_OUTCOME_AR, OUTCOME_AR, fmtDateTime, useNow, useOfficeScores } from "@/components/console/data";
import { ActionError, ConsoleTitle } from "@/components/console/shell";
import { sha256Hex } from "@/lib/crypto/hash";
import { usePlatformStore } from "@/lib/platform-store";

// Owner: M5-console. Field inspection form (blueprint-v2 §2, §11 step 6). Mobile first (375px).
// Evidence is hashed in the browser; only name, type and SHA-256 are kept (M4's hashFile not on main yet → sha256Hex fallback).

type Outcome = NonNullable<Inspection["outcome"]>;

export default function InspectionForm() {
  const { id } = useParams<{ id: string }>();
  const now = useNow();
  const ins = usePlatformStore((s) => s.inspections.find((i) => i.id === id));
  const office = usePlatformStore((s) => s.offices.find((o) => o.id === ins?.officeId));
  const save = usePlatformStore((s) => s.saveInspection);
  const scores = useOfficeScores(now);
  const [checklist, setChecklist] = useState(ins?.checklist ?? []);
  const [attachments, setAttachments] = useState<Attachment[]>(ins?.attachments ?? []);
  const [outcome, setOutcome] = useState<Outcome | undefined>(ins?.outcome);
  const [recommendation, setRecommendation] = useState<DecisionOutcome | "">(ins?.recommendation ?? "");
  const [report, setReport] = useState(ins?.reportAr ?? "");
  const [hashing, setHashing] = useState(false);
  const [error, setError] = useState<string>();
  const errId = useId();

  if (!ins || !office) return <EmptyState title="لم نجد هذه الزيارة" action={<Link className="control control-secondary" href="/admin">العودة</Link>}>تُسند الزيارة من ملف المكتب أو من الشكوى.</EmptyState>;
  const saved = !!ins.visitedAt;
  const s = scores.get(office.id)!.score;

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setHashing(true);
    const next = await Promise.all([...files].map(async (f, i): Promise<Attachment> =>
      ({ id: `ev-${Date.now().toString(36)}-${i}`, name: f.name, mime: f.type || "application/octet-stream", sha256: await sha256Hex(await f.arrayBuffer()) })));
    setAttachments((a) => [...a, ...next]);
    setHashing(false);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <p className="mb-3"><Link className="control-text inline-flex items-center gap-1" href={`/admin/offices/${office.id}`}><Icon name="back" className="size-4" />ملف المكتب</Link></p>
      <ConsoleTitle
        docket={[{ label: "الرقم", value: ins.id, mono: true }, { label: "الموعد", value: <DualDate date={ins.scheduledFor} /> }]}
        title="زيارة ميدانية"
        lede={<>{office.nameAr} · {ins.inspectorAlias}. سجّل ما شاهدته فقط. القرار لاحقًا لإنسان آخر بعد «حق الرد».</>} />

      {saved ? (
        <div className="grid gap-4">
          <p className="text-lg">النتيجة: <b>{INSPECTION_OUTCOME_AR[ins.outcome!]}</b>{ins.recommendation && <> · التوصية: {OUTCOME_AR[ins.recommendation]}</>}</p>
          <p className="text-sm text-ink-2">حُفظت {fmtDateTime(ins.visitedAt!)} وسُجّلت في السجل المتسلسل.</p>
          <p className="flex flex-wrap items-center gap-2">المؤشر بعد الزيارة: <ZoneBadge zone={s.zone} score={s.score} provisional={s.provisional} /></p>
          <p className="text-sm text-ink-2">المنطقة توصية. لا تتغير حالة المكتب إلا بقرار بشري بعد إشعاره ورده.</p>
          <ul className="grid gap-1">{ins.checklist.map((c) => <li key={c.itemAr} className="flex gap-2"><Icon name={c.ok ? "check" : "close"} className={c.ok ? "text-zone-green" : "text-zone-red"} /><span className="sr-only">{c.ok ? "نعم" : "لا"}: </span>{c.itemAr}{c.noteAr && <span className="text-ink-2"> — {c.noteAr}</span>}</li>)}</ul>
          {ins.reportAr && <p className="border-s-2 border-rule ps-3">{ins.reportAr}</p>}
          <Evidence attachments={ins.attachments} />
          <Link className="control control-primary justify-self-start" href={`/admin/offices/${office.id}`}>إلى ملف المكتب والقرار</Link>
        </div>
      ) : (
        <form className="grid gap-8" onSubmit={(e) => {
          e.preventDefault();
          const r = save(ins.id, { checklist, attachments, outcome, recommendation: recommendation || undefined, reportAr: report });
          setError(r.ok ? undefined : r.errorAr);
        }}>
          <section>
            <Clause index={1} as="h2" className="mb-3 text-[1.5rem]">قائمة التحقق</Clause>
            <ol className="grid gap-4">
              {checklist.map((c, i) => (
                <li key={c.itemAr} className="border-b border-rule pb-3">
                  <fieldset>
                    <legend className="font-medium">{c.itemAr}</legend>
                    <div className="mt-2 flex gap-2">
                      {([true, false] as const).map((v) => (
                        <label key={String(v)} className={`control control-secondary min-w-20 has-[:checked]:bg-diwan has-[:checked]:text-white has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-diwan`}>
                          <input type="radio" className="sr-only" name={`c${i}`} checked={c.ok === v} onChange={() => setChecklist((l) => l.map((x, j) => (j === i ? { ...x, ok: v } : x)))} />
                          {v ? "نعم" : "لا"}
                        </label>
                      ))}
                    </div>
                    <input aria-label={`ملاحظة: ${c.itemAr}`} placeholder="ملاحظة (اختياري)" className="field-input mt-2" value={c.noteAr ?? ""} onChange={(e) => setChecklist((l) => l.map((x, j) => (j === i ? { ...x, noteAr: e.target.value || undefined } : x)))} />
                  </fieldset>
                </li>
              ))}
            </ol>
          </section>

          <section>
            <Clause index={2} as="h2" className="mb-1 text-[1.5rem]">الأدلة</Clause>
            <p className="mb-3 text-sm text-ink-2">مثل صورة خطة التدريب المعلنة. تُحسب البصمة على جهازك، ونحفظ الاسم والبصمة فقط ولا نرفع الصورة. لا تصوّر أشخاصًا.</p>
            <label className="control control-secondary cursor-pointer">
              <Icon name="file" />{hashing ? "جارٍ حساب البصمة…" : "أرفق صورة أو مستندًا"}
              <input type="file" accept="image/*,application/pdf" multiple className="sr-only" onChange={(e) => void addFiles(e.target.files)} />
            </label>
            <Evidence attachments={attachments} />
          </section>

          <section className="grid gap-4">
            <Clause index={3} as="h2" className="text-[1.5rem]">النتيجة والتوصية</Clause>
            <fieldset className="grid gap-1">
              <legend className="font-medium">نتيجة الزيارة</legend>
              {(Object.keys(INSPECTION_OUTCOME_AR) as Outcome[]).map((o) => (
                <label key={o} className="flex min-h-11 items-center gap-3"><input type="radio" name="outcome" className="size-5" checked={outcome === o} onChange={() => setOutcome(o)} />{INSPECTION_OUTCOME_AR[o]}</label>
              ))}
            </fieldset>
            <Field id="rec" label="توصيتك لصاحب القرار (اختياري)">
              {(a) => <select {...a} className="field-input" value={recommendation} onChange={(e) => setRecommendation(e.target.value as DecisionOutcome | "")}><option value="">بلا توصية</option>{(Object.keys(OUTCOME_AR) as DecisionOutcome[]).map((o) => <option key={o} value={o}>{OUTCOME_AR[o]}</option>)}</select>}
            </Field>
            <Field id="report" label="ملخص ما شاهدته" hint="وقائع شاهدتها بنفسك، دون وصف أو حكم.">
              {(a) => <textarea {...a} rows={4} className="field-input" value={report} onChange={(e) => setReport(e.target.value)} />}
            </Field>
          </section>

          <ActionError id={errId} message={error} />
          <Button type="submit" className="w-full sm:w-auto sm:justify-self-start">حفظ تقرير الزيارة</Button>
        </form>
      )}
    </div>
  );
}

function Evidence({ attachments }: { attachments: Attachment[] }) {
  if (!attachments.length) return null;
  return (
    <ul className="mt-3 grid gap-2">
      {attachments.map((a, i) => (
        <li key={a.id} className="grid gap-0.5 border-b border-rule pb-2">
          <span><DocRef index={i + 1} label="مرفق" /> · {a.name}</span>
          <bdi dir="ltr" className="break-all font-mono text-xs text-ink-2">SHA-256 {a.sha256}</bdi>
        </li>
      ))}
    </ul>
  );
}
