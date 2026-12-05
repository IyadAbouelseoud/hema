"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useId, useMemo, useState } from "react";
import type { EventKind, FactEvent } from "@/lib/types";
import { Button, Clause, DocRef, DualDate, EmptyState, EvidenceChip, Field, Icon, LedgerTable, Money, NumberValue, Redacted, Sheet, WithMargin } from "@/components/ui";
import { CATEGORY_AR, PRIORITY_AR, STATUS_AR, actionAr, fmtDate, fmtDateTime, useCases, useNow } from "@/components/console/data";
import { useLiveTriage } from "@/components/console/complaints-table";
import { ActionError, ConsoleTitle, SlaChip } from "@/components/console/shell";
import { pendingRejectBy, usePlatformStore, type ReviewAction } from "@/lib/platform-store";

// Owner: M5-console. Complaint review (blueprint-v2 §7). The AI only summarises; humans decide.
// There is no single-click reject: propose_reject (admin A) → confirm_reject (a different admin B).

const KIND_AR: Partial<Record<EventKind, string>> = {
  salary_deposit: "إيداع أجر", return_request: "طلب إرجاع", return_executed: "إرجاع منفَّذ", outgoing_transfer: "تحويل صادر",
  atm_withdrawal: "سحب صراف", payday_confirmation: "إقرار استلام الأجر", attendance: "حضور", daily_report: "تقرير يومي", task: "مهمة", hours: "ساعات",
};
const TONE_AR = { calm: "هادئة", distressed: "قلِقة — ردّ بعناية", angry: "غاضبة — ردّ بهدوء" } as const;

export default function ComplaintReview() {
  const { id } = useParams<{ id: string }>();
  const now = useNow();
  const raw = usePlatformStore((s) => s.complaints.find((k) => k.id === id));
  const list = useMemo(() => (raw ? [raw] : []), [raw]);
  const [k] = useLiveTriage(list, now);
  const cases = useCases();
  const office = usePlatformStore((s) => s.offices.find((o) => o.id === raw?.officeId));
  const ai = usePlatformStore((s) => s.aiSummaries[id]);
  const opened = usePlatformStore((s) => s.openedIdentities.includes(id));
  const actor = usePlatformStore((s) => s.actor);
  const { reviewComplaint, saveAiSummary, openIdentity, assignInspection } = usePlatformStore.getState();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();
  const [aiState, setAiState] = useState<"idle" | "loading" | "error">("idle");
  const [inspectionId, setInspectionId] = useState<string>();
  const [reason, setReason] = useState("");
  const [showOpen, setShowOpen] = useState(false);
  const errId = useId();

  if (!k) return <EmptyState title="لم نجد هذه الشكوى" action={<Link className="control control-secondary" href="/admin">العودة لقائمة الفرز</Link>}>ربما أُعيدت بيانات العرض. ارجع للقائمة واختر شكوى.</EmptyState>;
  const t = k.triage!;
  const caseFile = cases.find((c) => c.id === k.caseId);
  const events: FactEvent[] = caseFile ? caseFile.events.filter((e) => k.eventIds.includes(e.id)) : [];
  const proposer = pendingRejectBy(k);
  const closed = k.status === "decided" || k.status === "closed";

  const act = (action: ReviewAction) => {
    const r = reviewComplaint(k.id, action, note);
    if (!r.ok) return setError(r.errorAr);
    setError(undefined); setNote("");
    if (action === "escalate_inspection") {
      const a = assignInspection({ officeId: k.officeId, complaintIds: [k.id], inspectorAlias: "المفتش الميداني (افتراضي)", scheduledFor: new Date(now.getTime() + 2 * 86_400_000).toISOString().slice(0, 10) });
      if (a.ok) setInspectionId(a.id);
    }
  };

  const polish = async () => {
    setAiState("loading");
    try {
      const res = await fetch("/api/triage", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ complaint: { id: k.id, category: k.category, narrativeAr: k.narrativeAr }, rules: { completeness: t.completeness, missingAr: t.missingAr, summaryAr: t.summaryAr } }) });
      if (!res.ok) throw new Error(String(res.status));
      const body = await res.json() as { ai: { summaryAr: string; missingAr: string[]; toneFlag: "calm" | "distressed" | "angry" }; mode: "gemini" | "rules" };
      saveAiSummary(k.id, { ...body.ai, mode: body.mode });
      setAiState("idle");
    } catch { setAiState("error"); }
  };

  return (
    <>
      <p className="mb-3"><Link className="control-text inline-flex items-center gap-1" href="/admin"><Icon name="back" className="size-4" />قائمة الفرز</Link></p>
      <ConsoleTitle
        docket={[{ label: "الرقم", value: k.id, mono: true }, { label: "التاريخ", value: <DualDate date={k.createdAt} /> }, { label: "المرفقات", value: <><NumberValue value={k.eventIds.length} /> واقعة من ملف المتدرب</> }]}
        title={CATEGORY_AR[k.category]}
        lede={<>{office?.nameAr} · <span className="font-medium text-ink">{STATUS_AR[k.status]}</span></>} />

      <div className="mb-8 flex flex-wrap items-center gap-3">
        <span className="tag border-rule bg-sheet">الأولوية: {PRIORITY_AR[t.priority]}</span>
        {!closed && <SlaChip dueAt={k.slaDueAt} now={now} label="مهلة المراجعة" />}
        <span className="tag border-rule bg-sheet">{k.anonymousToOffice ? "الاسم محجوب عن المكتب" : "يقبل المتدرب ظهور اسمه للمكتب"}</span>
      </div>

      <WithMargin margin={<>
        <p className="font-medium text-ink">المتدرب</p>
        <p className="mt-1">{opened ? k.traineeAlias : <Redacted />}</p>
        {!opened && (showOpen ? (
          <div className="mt-2 grid gap-2">
            <Field id="reason" label="سبب فتح الاسم" hint="يُسجَّل في السجل المتسلسل.">{(a) => <input {...a} className="field-input" value={reason} onChange={(e) => setReason(e.target.value)} />}</Field>
            <Button variant="secondary" onClick={() => { const r = openIdentity(k.id, reason); if (!r.ok) setError(r.errorAr); else setShowOpen(false); }}>افتح الاسم</Button>
          </div>
        ) : <Button variant="text" className="mt-1 min-h-9 px-0" onClick={() => setShowOpen(true)}>فتح الاسم بسبب مكتوب</Button>)}
        <p className="mt-4">لا يرى المكتب اسم المتدرب ما لم يوافق. الوقائع تُعرض بلا اسم عند إشعار المكتب.</p>
      </>}>
        <Clause index={1} className="mb-3">رواية المتدرب</Clause>
        <blockquote className="border-s-2 border-rule ps-4 text-lg leading-loose">{k.narrativeAr}</blockquote>
      </WithMargin>

      <section className="mt-10" aria-label="الوقائع المرتبطة">
        <Clause index={2} className="mb-3">الوقائع المرتبطة من ملف المتدرب</Clause>
        {events.length ? (
          <LedgerTable caption="الوقائع المرتبطة بالشكوى">
            <thead><tr><th scope="col">الواقعة</th><th scope="col">التاريخ</th><th scope="col">النوع</th><th scope="col">المبلغ</th><th scope="col">درجة الإثبات</th></tr></thead>
            <tbody>
              {events.map((e, i) => (
                <tr key={e.id}>
                  <td><DocRef index={i + 1} /></td><td>{fmtDate(e.date)}</td><td>{KIND_AR[e.kind] ?? e.kind}{e.payday && ` (${e.payday.month})`}</td>
                  <td>{e.amount != null ? <Money amount={e.amount} currency /> : e.payday?.receivedAmount != null ? <Money amount={e.payday.receivedAmount} currency /> : "—"}</td>
                  <td><EvidenceChip level={e.source.evidence} /></td>
                </tr>
              ))}
            </tbody>
          </LedgerTable>
        ) : <EmptyState title="لا توجد وقائع مرتبطة بعد">الفرز لا يرفض الشكوى لهذا السبب. اطلب من المتدرب ربط واقعة أو إرفاق دليل.</EmptyState>}
        {caseFile && <p className="mt-2 text-sm"><Link className="control-text" href={`/case/${caseFile.id}/result`}>افتح أرقام المتدرب ومصادرها</Link></p>}
      </section>

      <section className="mt-10 grid gap-6 lg:grid-cols-[2fr_1fr]" aria-label="الفرز">
        <div>
          <Clause index={3} className="mb-3">نتيجة الفرز بالقواعد</Clause>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">
            <div><dt className="text-sm text-ink-2">الاكتمال</dt><dd className="display text-[2rem]"><bdi dir="ltr" className="tabular-nums">{t.completeness}%</bdi></dd></div>
            <div><dt className="text-sm text-ink-2">موثّق</dt><dd className="display text-[2rem]"><NumberValue value={t.evidence.documented} /></dd></div>
            <div><dt className="text-sm text-ink-2">رسائل وقرائن</dt><dd className="display text-[2rem]"><NumberValue value={t.evidence.message + t.evidence.circumstantial} /></dd></div>
            <div><dt className="text-sm text-ink-2">إفادات</dt><dd className="display text-[2rem]"><NumberValue value={t.evidence.statement} /></dd></div>
          </dl>
          <p className="mt-3">{t.summaryAr}</p>
          <p className="mt-2 font-medium">{t.recommendation === "forward" ? "توصية القواعد: تُحال إلى مراجِع بشري." : "توصية القواعد: يُطلب من المتدرب ما ينقص. لا رفض."}</p>
          {t.missingAr.length > 0 && (
            <div className="mt-3"><p className="text-sm text-ink-2">ما ينقص (يُعرض للمتدرب بلطف):</p>
              <ul className="ms-5 list-disc">{t.missingAr.map((m) => <li key={m}>{m}</li>)}</ul></div>
          )}
        </div>
        <Sheet>
          <h3 className="font-semibold">ملخص آلي — للمساعدة فقط</h3>
          {ai ? (
            <>
              <p className="mt-1 text-xs text-ink-2">المصدر: {ai.mode === "gemini" ? "Gemini" : "نص القواعد (بلا مفتاح)"} · {fmtDateTime(ai.at)}</p>
              <p className="mt-2">{ai.summaryAr}</p>
              <p className="mt-2 text-sm">نبرة الشكوى: {TONE_AR[ai.toneFlag]}. لا تغيّر النبرة الأولوية.</p>
            </>
          ) : <p className="mt-2 text-ink-2">لا يقرّر الملخص شيئًا ولا يقترح الرفض.</p>}
          <Button variant="secondary" className="mt-3" disabled={aiState === "loading"} onClick={polish}>{aiState === "loading" ? "جارٍ التلخيص…" : ai ? "أعد التلخيص" : "اطلب ملخصًا آليًا"}</Button>
          {aiState === "error" && <p className="mt-2 text-sm text-zone-red">تعذّر الاتصال. نتيجة القواعد أعلاه تكفي للمراجعة.</p>}
        </Sheet>
      </section>

      <section className="mt-10" aria-label="الإجراء">
        <Clause index={4} className="mb-3">الإجراء البشري</Clause>
        {closed ? <p className="text-ink-2">الشكوى {STATUS_AR[k.status]}. لا إجراءات متاحة.</p> : (
          <div className="grid max-w-3xl gap-4">
            {proposer && (
              <p className="border border-zone-yellow/40 bg-sheet p-3">
                اقترح <b>{proposer}</b> رفض الشكوى. {proposer === actor ? "الرفض يحتاج مراجِعًا ثانيًا: بدّل المراجِع من الشريط أعلاه." : "راجع الملاحظة في السجل، ثم أكّد أو أعد الشكوى للمراجعة."}
              </p>
            )}
            <Field id="note" label="ملاحظة المراجِع" hint="مطلوبة لطلب المعلومات والإحالة والرفض. تظهر في سجل المراجعة.">
              {(a) => <textarea {...a} aria-describedby={[a["aria-describedby"], error ? errId : undefined].filter(Boolean).join(" ") || undefined} rows={3} className="field-input" value={note} onChange={(e) => setNote(e.target.value)} />}
            </Field>
            <ActionError id={errId} message={error} />
            <div className="flex flex-wrap gap-3">
              {proposer ? (
                <>
                  <Button variant="secondary" onClick={() => act("confirm_reject")}>تأكيد الرفض (مراجِع ثانٍ)</Button>
                  <Button onClick={() => act("forward")}>لا أؤكد — أعدها للمراجعة</Button>
                </>
              ) : (
                <>
                  {k.status !== "in_review" && <Button onClick={() => act("forward")}>قبول للمراجعة البشرية</Button>}
                  <Button variant="secondary" onClick={() => { if (!note) setNote(t.missingAr.join("\n") || "نحتاج تفاصيل إضافية لنكمل المراجعة."); else act("request_info"); }}>
                    {note ? "أرسل طلب المعلومات" : "طلب معلومات من المتدرب"}
                  </Button>
                  <Button variant="secondary" onClick={() => act("escalate_inspection")}>إحالة لزيارة ميدانية</Button>
                  <Button variant="text" onClick={() => act("propose_reject")}>اقتراح رفض (يحتاج مراجِعًا ثانيًا)</Button>
                </>
              )}
            </div>
          </div>
        )}
        {(inspectionId || k.status === "inspection") && (
          <p className="mt-4"><Link className="control control-secondary" href={inspectionId ? `/admin/inspections/${inspectionId}` : `/admin/offices/${k.officeId}`}>افتح الزيارة الميدانية</Link></p>
        )}
      </section>

      <section className="mt-10" aria-label="سجل المراجعة">
        <Clause index={5} className="mb-3">سجل المراجعة</Clause>
        {k.reviews.length ? (
          <ol className="grid gap-3">
            {k.reviews.map((r, i) => (
              <li key={i} className="border-b border-rule pb-2">
                <p><b>{actionAr(`complaint.${r.action}`)}</b> · {r.by} · <span className="text-ink-2">{fmtDateTime(r.at)}</span></p>
                <p className="text-ink-2">{r.noteAr}</p>
              </li>
            ))}
          </ol>
        ) : <p className="text-ink-2">لم يراجعها إنسان بعد. فرزتها القواعد آليًا عند وصولها.</p>}
      </section>
    </>
  );
}
