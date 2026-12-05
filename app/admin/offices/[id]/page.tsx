"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useId, useState } from "react";
import type { DecisionOutcome, RouteId } from "@/lib/types";
import { Button, Clause, DualDate, EmptyState, Field, Icon, LedgerTable, NumberValue, Sheet, SimBadge, WithMargin, ZoneBadge } from "@/components/ui";
import { OFFICE_STATUS_AR, OUTCOME_AR, INSPECTION_OUTCOME_AR, STATUS_AR, fmtDate, fmtDateTime, useCases, useNow, useOfficeScores } from "@/components/console/data";
import { ActionError, ConsoleTitle, SlaChip } from "@/components/console/shell";
import { relocationOptions, RULES } from "@/lib/engine";
import { ROUTES } from "@/lib/routing";
import { hasVerifiedEvidence, latestNotice, MIN_RATIONALE, usePlatformStore } from "@/lib/platform-store";

// Owner: M5-console. Office profile (blueprint-v2 §5): explained score, «حق الرد», human decision, printed referral, affected trainees.

const OUTCOMES: DecisionOutcome[] = ["keep", "improvement_plan", "suspend_training", "remove_and_refer"];
const DEFAULT_ROUTES: Record<DecisionOutcome, RouteId[]> = { keep: [], improvement_plan: ["MOJ_SBA"], suspend_training: ["MOJ_SBA"], remove_and_refer: ["MOJ_SBA", "LABOR_CLAIM", "HRSD"] };

export default function OfficeProfile() {
  const { id } = useParams<{ id: string }>();
  const now = useNow();
  const scores = useOfficeScores(now);
  const cases = useCases();
  const st = usePlatformStore();
  const office = st.offices.find((o) => o.id === id);
  const [error, setError] = useState<string>();
  const errId = useId();
  if (!office) return <EmptyState title="لم نجد هذا المكتب" action={<Link className="control control-secondary" href="/admin">العودة</Link>} />;

  const { score, signals } = scores.get(office.id)!;
  const notice = latestNotice(st, office.id);
  const inspections = st.inspections.filter((i) => i.officeId === office.id);
  const decisions = st.decisions.filter((d) => d.officeId === office.id).reverse();
  const complaints = st.complaints.filter((k) => k.officeId === office.id);
  const trainees = cases.filter((c) => c.officeId === office.id);
  const totalW = score.components.reduce((a, c) => a + c.weight, 0);
  const affected = office.status === "removed" || office.status === "training_suspended";
  const scoreList = [...scores.values()].map((x) => x.score);

  const assign = () => {
    const r = st.assignInspection({ officeId: office.id, complaintIds: complaints.filter((k) => !["closed", "decided"].includes(k.status)).map((k) => k.id), inspectorAlias: "المفتش الميداني (افتراضي)", scheduledFor: new Date(now.getTime() + 2 * 86_400_000).toISOString().slice(0, 10) });
    if (!r.ok) setError(r.errorAr);
  };

  return (
    <>
      <p className="mb-3"><Link className="control-text inline-flex items-center gap-1" href="/admin"><Icon name="back" className="size-4" />قائمة الفرز</Link></p>
      <ConsoleTitle
        docket={[{ label: "الترخيص", value: office.licenceRef, mono: true }, { label: "التاريخ", value: <DualDate date={now} /> }, { label: "المتدربون", value: <><NumberValue value={trainees.length} /> في المنصة · <NumberValue value={office.capacity} /> مقاعد</> }]}
        title={office.nameAr}
        lede={<>{office.city} · {office.practiceAreas.join("، ")}</>} />
      <div className="mb-8 flex flex-wrap items-center gap-3">
        <ZoneBadge zone={score.zone} score={score.score} provisional={score.provisional} />
        <span className="tag border-ink bg-sheet">الحالة الرسمية: {OFFICE_STATUS_AR[office.status]}</span>
      </div>
      <ActionError id={errId} message={error} />

      <WithMargin margin={<>
        <p>المنطقة <b className="text-ink">توصية</b>، لا تغيّر حالة المكتب. التغيير بقرار بشري بعد إشعار المكتب ورده.</p>
        <p className="mt-3">مصدر الرقم: وقائع مؤكدة من ملفات المتدربين، وشكاوى راجعها إنسان، ونتيجة الزيارة الميدانية.</p>
        <p className="mt-3">إصدار المحرك <bdi dir="ltr" className="font-mono">{score.engineVersion}</bdi></p>
      </>}>
        <Clause index={1} className="mb-3">مكونات مؤشر العدالة</Clause>
        <LedgerTable caption="مكونات مؤشر العدالة">
          <thead><tr><th scope="col">المكوّن</th><th scope="col">الوزن</th><th scope="col">القيمة</th><th scope="col">الإسهام</th><th scope="col">مصدر الرقم</th></tr></thead>
          <tbody>
            {score.components.map((c) => (
              <tr key={c.key}>
                <td className="font-medium">{c.labelAr}</td><td><NumberValue value={c.weight} className="font-mono" /></td>
                <td className={c.value < 75 ? "text-zone-red" : ""}><NumberValue value={c.value} className="font-mono" /></td>
                <td><NumberValue value={Math.round((c.value * c.weight) / totalW)} className="font-mono" /></td>
                <td className="text-ink-2">{c.noteAr}</td>
              </tr>
            ))}
            <tr className="ledger-total"><td>المؤشر{signals.inspection && ` (بعد سقف الزيارة: ${INSPECTION_OUTCOME_AR[signals.inspection]})`}</td><td /><td><NumberValue value={score.score} className="font-mono" /></td><td /><td /></tr>
          </tbody>
        </LedgerTable>
        {score.reasonsAr.length > 0 && <ul className="mt-3 ms-5 list-disc text-sm">{score.reasonsAr.map((r) => <li key={r}>{r}</li>)}</ul>}
        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-4">
          <div><dt className="text-ink-2">أشهر مرصودة</dt><dd><NumberValue value={signals.monthsObserved} /></dd></div>
          <div><dt className="text-ink-2">إقرارات الأجر</dt><dd>استلام <NumberValue value={signals.pay.received} /> · تأخر <NumberValue value={signals.pay.late} /> · جزئي <NumberValue value={signals.pay.partial} /> · لم يصل <NumberValue value={signals.pay.not_received} /></dd></div>
          <div><dt className="text-ink-2">شكاوى مفتوحة / ثبتت</dt><dd><NumberValue value={signals.complaintsOpen} /> / <NumberValue value={signals.complaintsSubstantiated} /></dd></div>
          <div><dt className="text-ink-2">أسابيع دون الحد الأدنى</dt><dd><NumberValue value={signals.hoursBelowMinWeeks} /> <span className="text-ink-2">(تُحسب على نزاهة المتدرب لا المكتب)</span></dd></div>
        </dl>
      </WithMargin>

      <section className="mt-10" aria-label="الزيارة الميدانية">
        <Clause index={2} className="mb-3">الزيارة الميدانية</Clause>
        {inspections.length ? (
          <ul className="grid gap-2">
            {inspections.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-3 border-b border-rule pb-2">
                <span>{i.inspectorAlias} · موعدها {fmtDate(i.scheduledFor)}</span>
                <span className="font-medium">{i.outcome ? `النتيجة: ${INSPECTION_OUTCOME_AR[i.outcome]}` : "لم تُنفّذ بعد"}</span>
                <Link className="control control-text min-h-9 px-1" href={`/admin/inspections/${i.id}`}>{i.outcome ? "اقرأ التقرير" : "افتح نموذج الزيارة"}</Link>
              </li>
            ))}
          </ul>
        ) : <p className="text-ink-2">لا زيارة مسندة.</p>}
        {!inspections.some((i) => !i.outcome) && <Button variant="secondary" className="mt-3" onClick={assign}>إسناد زيارة ميدانية</Button>}
      </section>

      <section className="mt-10" aria-label="حق الرد">
        <Clause index={3} className="mb-1">حق الرد</Clause>
        <p className="mb-3 text-sm text-ink-2">يرى المكتب المسودة وأسبابها قبل أي قرار، وله <NumberValue value={RULES.OFFICE_REPLY_DAYS} /> يومًا للرد. يُعرض رده بجانب القرار.</p>
        <NoticePanel officeId={office.id} zone={score.zone} score={score.score} reasons={score.reasonsAr} now={now} onError={setError} />
      </section>

      <section className="mt-10" aria-label="القرار">
        <Clause index={4} className="mb-3">القرار البشري</Clause>
        <DecisionForm officeId={office.id} hasNotice={!!notice} replied={!!notice?.replyAr} evidence={hasVerifiedEvidence(st, office.id)} />
        {decisions.map((d) => (
          <article key={d.id} className="mt-6 border-t-2 border-ink pt-4">
            <h3 className="display text-[1.75rem]">{OUTCOME_AR[d.outcome]}</h3>
            <p className="text-sm text-ink-2">{d.decidedBy} · {fmtDateTime(d.decidedAt)}</p>
            <div className="mt-3 grid gap-4 lg:grid-cols-2">
              <Sheet><h4 className="font-semibold">أسباب القرار</h4><p className="mt-1">{d.rationaleAr}</p></Sheet>
              <Sheet><h4 className="font-semibold">رد المكتب</h4><p className="mt-1">{d.officeReplyAr ?? "لم يرد المكتب خلال المهلة."}</p></Sheet>
            </div>
            <p className="mt-3 flex flex-wrap items-center gap-2">مهلة الاعتراض <NumberValue value={RULES.APPEAL_DAYS} /> يومًا: <SlaChip dueAt={d.appealDeadline} now={now} label="مهلة الاعتراض" /> <span className="text-sm text-ink-2">لا يُنشر القرار قبل البت في الاعتراض.</span></p>
            {d.referralRouteIds.length > 0 && (
              <div className="mt-4 border border-dashed border-ink-2 p-4">
                <p className="font-semibold">جهات الإحالة — مطبوعة للجهة المختصة. لا يُرسل شيء آليًا.</p>
                <ol className="mt-2 ms-5 list-decimal">{d.referralRouteIds.map((r) => <li key={r}><b>{ROUTES[r].nameAr}</b> <span className="text-ink-2">— {ROUTES[r].whenAr}</span></li>)}</ol>
                <Button variant="secondary" className="no-print mt-3" onClick={() => window.print()}><Icon name="print" />طباعة القرار والإحالة</Button>
              </div>
            )}
          </article>
        ))}
      </section>

      {affected && (
        <section className="mt-10" aria-label="المتدربون المتأثرون">
          <Clause index={5} className="mb-1">المتدربون المتأثرون</Clause>
          <p className="mb-3 text-sm text-ink-2">يختار كل متدرب مكتبه الجديد بنفسه. لا يُسند أحد تلقائيًا. نوصي باحتساب ساعاته المعتمدة (بانتظار تأكيد قانوني).</p>
          <LedgerTable caption="المتدربون المتأثرون بالقرار">
            <thead><tr><th scope="col">المتدرب</th><th scope="col">الإشعار</th><th scope="col">الخيارات المتاحة له</th><th scope="col">اختياره</th></tr></thead>
            <tbody>
              {trainees.map((c) => {
                const choice = st.relocations.find((r) => r.caseId === c.id);
                const opts = relocationOptions(c, st.offices, scoreList);
                return (
                  <tr key={c.id}>
                    <td className="font-medium">{c.traineeAlias}</td>
                    <td>إشعار بالانتقال <Link className="control-text block text-sm" href={`/case/${c.id}/relocate`}>ما يراه المتدرب</Link></td>
                    <td className="text-sm">{opts.map((o) => st.offices.find((x) => x.id === o.officeId)?.nameAr).join(" · ") || "لا مكاتب خضراء بمقاعد الآن"}</td>
                    <td>{choice ? st.offices.find((o) => o.id === choice.toOfficeId)?.nameAr : <span className="text-ink-2">بانتظار اختيار المتدرب</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </LedgerTable>
        </section>
      )}

      <section className="mt-10" aria-label="الشكاوى">
        <Clause index={affected ? 6 : 5} className="mb-3">شكاوى هذا المكتب</Clause>
        {complaints.length ? (
          <ul className="grid gap-1">{complaints.map((k) => <li key={k.id}><Link className="control-text" href={`/admin/complaints/${k.id}`}><bdi dir="ltr" className="font-mono">{k.id}</bdi></Link> — {STATUS_AR[k.status]}</li>)}</ul>
        ) : <p className="text-ink-2">لا شكاوى.</p>}
      </section>
    </>
  );
}

function NoticePanel({ officeId, zone, score, reasons, now, onError }: { officeId: string; zone: "green" | "yellow" | "red"; score: number; reasons: string[]; now: Date; onError: (m?: string) => void }) {
  const notices = usePlatformStore((s) => s.notices);
  const { issueNotice, recordOfficeReply } = usePlatformStore.getState();
  const notice = latestNotice({ notices }, officeId);
  const [proposed, setProposed] = useState<DecisionOutcome>(zone === "red" ? "remove_and_refer" : "improvement_plan");
  const [reply, setReply] = useState("");
  if (!notice) return (
    <div className="grid max-w-2xl gap-3">
      <Field id="proposed" label="القرار المقترح في المسودة">
        {(a) => <select {...a} className="field-input" value={proposed} onChange={(e) => setProposed(e.target.value as DecisionOutcome)}>{OUTCOMES.filter((o) => o !== "keep").map((o) => <option key={o} value={o}>{OUTCOME_AR[o]}</option>)}</select>}
      </Field>
      <Button className="justify-self-start" onClick={() => { const r = issueNotice({ officeId, zone, score, reasonsAr: reasons, proposedOutcome: proposed }); onError(r.ok ? undefined : r.errorAr); }}>إصدار إشعار المسودة للمكتب</Button>
    </div>
  );
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Sheet>
        <h3 className="font-semibold">المسودة كما يراها المكتب</h3>
        <p className="mt-2"><ZoneBadge zone={notice.zone} score={notice.score} /></p>
        <p className="mt-2">القرار المقترح: <b>{OUTCOME_AR[notice.proposedOutcome]}</b></p>
        {notice.reasonsAr.length > 0 && <ul className="mt-2 ms-5 list-disc text-sm">{notice.reasonsAr.map((r) => <li key={r}>{r}</li>)}</ul>}
        <p className="mt-2 text-sm text-ink-2">صدر {fmtDateTime(notice.issuedAt)} · {notice.issuedBy}</p>
        <p className="mt-2"><SlaChip dueAt={notice.replyDueAt} now={now} label="مهلة الرد" /></p>
      </Sheet>
      <Sheet>
        <h3 className="font-semibold">رد المكتب</h3>
        <p className="mt-1"><SimBadge body="بوابة المكاتب في هيئة المحامين" /></p>
        {notice.replyAr ? (
          <><p className="mt-2">{notice.replyAr}</p><p className="mt-1 text-sm text-ink-2">ورد {fmtDateTime(notice.repliedAt!)}</p></>
        ) : (
          <div className="mt-2 grid gap-2">
            <Field id="reply" label="نص رد المكتب (يكتبه المكتب من بوابته)">{(a) => <textarea {...a} rows={3} className="field-input" value={reply} onChange={(e) => setReply(e.target.value)} />}</Field>
            <Button variant="secondary" className="justify-self-start" onClick={() => { const r = recordOfficeReply(notice.id, reply); onError(r.ok ? undefined : r.errorAr); }}>تسجيل رد المكتب</Button>
          </div>
        )}
      </Sheet>
    </div>
  );
}

function DecisionForm({ officeId, hasNotice, replied, evidence }: { officeId: string; hasNotice: boolean; replied: boolean; evidence: boolean }) {
  const decide = usePlatformStore((s) => s.decide);
  const [outcome, setOutcome] = useState<DecisionOutcome>("improvement_plan");
  const [rationale, setRationale] = useState("");
  const [routes, setRoutes] = useState<RouteId[]>(DEFAULT_ROUTES.improvement_plan);
  const [error, setError] = useState<string>();
  const [done, setDone] = useState(false);
  const errId = useId();
  const pre = [
    { ok: hasNotice, label: "صدر إشعار «حق الرد» للمكتب" },
    { ok: replied, label: "سُجّل رد المكتب (أو انتهت المهلة)" },
    { ok: evidence, label: "زيارة بنتيجة «جسيمة» أو شكوى ثبتت (للإيقاف والإخراج فقط)" },
  ];
  return (
    <form className="grid max-w-3xl gap-4" onSubmit={(e) => {
      e.preventDefault();
      const r = decide({ officeId, outcome, rationaleAr: rationale, referralRouteIds: routes });
      if (!r.ok) { setError(r.errorAr); setDone(false); } else { setError(undefined); setRationale(""); setDone(true); }
    }}>
      <ul className="grid gap-1 text-sm" aria-label="شروط القرار">
        {pre.map((p) => <li key={p.label} className="flex items-center gap-2"><Icon name={p.ok ? "check" : "close"} className={`size-4 ${p.ok ? "text-zone-green" : "text-ink-2"}`} /><span className="sr-only">{p.ok ? "متحقق" : "غير متحقق"}: </span>{p.label}</li>)}
      </ul>
      <fieldset className="grid gap-2">
        <legend className="font-medium">القرار</legend>
        {OUTCOMES.map((o) => (
          <label key={o} className="flex min-h-11 items-center gap-3">
            <input type="radio" name="outcome" value={o} checked={outcome === o} onChange={() => { setOutcome(o); setRoutes(DEFAULT_ROUTES[o]); }} className="size-5" />
            {OUTCOME_AR[o]}
          </label>
        ))}
      </fieldset>
      <Field id="rationale" label="أسباب القرار (وقائع، لا أحكام)" hint={`مطلوبة، ${MIN_RATIONALE} حرفًا على الأقل. اذكر الوقائع ومصدرها.`}>
        {(a) => <textarea {...a} rows={4} className="field-input" value={rationale} onChange={(e) => setRationale(e.target.value)} />}
      </Field>
      <fieldset className="grid gap-1">
        <legend className="font-medium">جهات الإحالة (تُطبع ولا تُرسل)</legend>
        {(Object.keys(ROUTES) as RouteId[]).map((r) => (
          <label key={r} className="flex min-h-11 items-center gap-3">
            <input type="checkbox" className="size-5" checked={routes.includes(r)} onChange={(e) => setRoutes(e.target.checked ? [...routes, r] : routes.filter((x) => x !== r))} />
            <span>{ROUTES[r].nameAr} <span className="text-sm text-ink-2">— {ROUTES[r].whenAr}</span></span>
          </label>
        ))}
      </fieldset>
      <ActionError id={errId} message={error} />
      {done && <p role="status" className="text-zone-green">سُجّل القرار في السجل المتسلسل.</p>}
      <Button type="submit" className="justify-self-start">اعتماد القرار</Button>
    </form>
  );
}
