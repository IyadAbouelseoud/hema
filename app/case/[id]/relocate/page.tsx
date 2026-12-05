"use client";

import { useEffect, useMemo, useState } from "react";
import { Button, ButtonLink, Clause, EmptyState, LedgerTable, NumberValue, Sheet, ZoneBadge } from "@/components/ui";
import { confirmed, LtrText } from "@/components/journey/events";
import { CasePage } from "@/components/journey/shell";
import { fingerprint, FINGERPRINT_NOTE_AR } from "@/lib/crypto/hash";
import { attendanceMinutes, relocationOptions, scoreOffice, signalsFromCases } from "@/lib/engine";
import { latestInspection, mergeCases, usePlatformStore } from "@/lib/platform-store";
import { useCaseStore } from "@/lib/store";
import type { CaseFile, HoursStatement } from "@/lib/types";

// M3's hoursStatement is on a separate branch. Use confirmed attendance and approved reports until it lands.
function statementFor(c: CaseFile, now: Date): HoursStatement {
  const events = confirmed(c);
  const signed = events.flatMap((e) => e.report?.signoff.status === "approved" ? [e.report] : []);
  return {
    caseId: c.id, fromOfficeId: c.officeId ?? "", generatedAt: now.toISOString(),
    loggedHours: events.reduce((minutes, e) => minutes + attendanceMinutes(e), 0) / 60,
    signedHours: signed.reduce((hours, report) => hours + (report.hours ?? 0), 0),
    planItemsCovered: [...new Set(signed.flatMap((report) => report.inPlan && report.planItem ? [report.planItem] : []))],
  };
}

function Relocate({ c }: { c: CaseFile }) {
  const [now] = useState(() => new Date());
  const [selection, setSelection] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const offices = usePlatformStore((s) => s.offices);
  const inspections = usePlatformStore((s) => s.inspections);
  const complaints = usePlatformStore((s) => s.complaints);
  const choice = usePlatformStore((s) => s.relocations.find((r) => r.caseId === c.id));
  const cases = useCaseStore((s) => s.cases);
  const saved = useCaseStore((s) => s.relocationStatements?.[c.id]);
  const office = offices.find((o) => o.id === c.officeId);
  const eligible = office?.status === "removed" || office?.status === "training_suspended";
  const merged = mergeCases(cases);
  const scores = offices.map((o) => scoreOffice(signalsFromCases(o.id, merged, complaints, latestInspection({ inspections }, o.id)?.outcome, now), now));
  const options = eligible ? relocationOptions(c, offices, scores) : [];
  const statement = useMemo(() => saved ?? statementFor(c, now), [c, now, saved]);
  const selectedOffice = offices.find((o) => o.id === selection);
  const [preview, setPreview] = useState<HoursStatement>();
  const [fingerprinted, setFingerprinted] = useState<{ source: HoursStatement; hash: string }>();

  useEffect(() => {
    if ((!eligible && !choice) || statement.fingerprint) return;
    let active = true;
    void fingerprint(statement).then((hash) => {
      if (active) setFingerprinted({ source: statement, hash });
    }).catch(() => { if (active) setError("تعذّر حساب بصمة البيان. حاول تحديث الصفحة."); });
    return () => { active = false; };
  }, [choice, eligible, statement]);

  async function review(officeId: string) {
    setError("");
    setBusy(true);
    try {
      const next = statementFor(useCaseStore.getState().cases[c.id], new Date());
      setPreview({ ...next, fingerprint: await fingerprint(next) });
      setSelection(officeId);
    } catch {
      setError("تعذّر حساب بصمة البيان. حاول مرة أخرى.");
    } finally {
      setBusy(false);
    }
  }

  function save() {
    if (!office || !selection || !preview) return;
    const platform = usePlatformStore.getState();
    const liveCases = mergeCases(useCaseStore.getState().cases);
    const current = liveCases.find((file) => file.id === c.id);
    const time = new Date();
    const liveScores = platform.offices.map((o) => scoreOffice(signalsFromCases(o.id, liveCases, platform.complaints, latestInspection(platform, o.id)?.outcome, time), time));
    if (!current || !relocationOptions(current, platform.offices, liveScores).some((o) => o.officeId === selection)) {
      setError("تغيّرت الخيارات المتاحة. ارجع إلى القائمة واختر من جديد.");
      return;
    }
    const result = platform.chooseRelocation({ caseId: c.id, fromOfficeId: office.id, toOfficeId: selection, traineeAlias: c.traineeAlias });
    if (!result.ok) {
      setError(result.errorAr);
      return;
    }
    useCaseStore.getState().saveRelocationStatement(c.id, preview);
    setSelection(undefined);
  }

  if (!eligible && !choice) return <EmptyState title="لا توجد خيارات انتقال لهذا الملف الآن"
    action={<ButtonLink href="/today">العودة إلى اليوم</ButtonLink>}>تظهر الخيارات بعد قرار بشري بإيقاف التدريب في المكتب أو إزالته.</EmptyState>;

  const displayed = preview && selection ? preview : { ...statement, fingerprint: statement.fingerprint ?? (fingerprinted?.source === statement ? fingerprinted.hash : undefined) };
  return <>
    <Sheet className="grid gap-3">
      <Clause index={1}>بيان ساعات التدريب</Clause>
      <p>تدريبك محفوظ في سجلّك. نوصي باحتساب الساعات المعتمدة عند الانتقال.</p>
      <LedgerTable caption="بيان ساعات التدريب">
        <tbody>
          <tr><th scope="row">الساعات المسجّلة</th><td><NumberValue value={displayed.loggedHours} /></td><td>سجل الحضور المؤكّد</td></tr>
          <tr><th scope="row">الساعات المعتمدة</th><td><NumberValue value={displayed.signedHours} /></td><td>تقارير المشرف المعتمدة</td></tr>
          <tr><th scope="row">بنود الخطة المغطاة</th><td colSpan={2}>{displayed.planItemsCovered.join("، ") || "لا توجد بنود معتمدة بعد"}</td></tr>
        </tbody>
      </LedgerTable>
      {displayed.fingerprint ? <div className="grid gap-1">
        <h3 className="font-medium">بصمة البيان</h3>
        <bdi dir="ltr" className="break-all font-mono text-sm">{displayed.fingerprint}</bdi>
        <p className="text-sm text-ink-2">{FINGERPRINT_NOTE_AR}</p>
      </div> : <p className="text-sm text-ink-2">جارٍ إعداد بصمة البيان.</p>}
    </Sheet>
    <Sheet className="grid gap-3">
      <Clause index={2}>{choice ? "تم حفظ اختيارك" : selection ? "راجع قبل التأكيد" : "اختر مكتب تدريب"}</Clause>
      {choice ? <>
        <p role="status">اختيارك: {offices.find((o) => o.id === choice.toOfficeId)?.nameAr ?? "المكتب المختار"}</p>
        <p>{saved ? "حُفظ طلب الانتقال وبيان الساعات في العرض التجريبي." : "حُفظ طلب الانتقال في العرض التجريبي."}</p>
        <ButtonLink className="justify-self-start" href="/today">العودة إلى اليوم</ButtonLink>
      </> : selection ? <>
        <p>{selectedOffice?.nameAr} · {selectedOffice?.city}</p>
        <p>سيُحفظ اختيارك مع بيان الساعات في المنصة التجريبية.</p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={save}>تأكيد اختيار المكتب</Button>
          <Button variant="text" onClick={() => { setSelection(undefined); setError(""); }}>غيّر اختيارك</Button>
        </div>
      </> : options.length ? <>
        <p>الخيارات مرتبة بحسب المدينة ومجالات التدريب. القرار لك.</p>
        <ul className="divide-y divide-rule">
          {options.map((opt) => {
            const offered = offices.find((o) => o.id === opt.officeId)!;
            return <li key={opt.officeId} className="grid gap-2 py-4">
              <h3 className="font-semibold">{offered.nameAr} · {offered.city}</h3>
              <div><ZoneBadge zone={opt.zone} score={opt.score} provisional={scores.find((s) => s.officeId === opt.officeId)?.provisional} /></div>
              <ul className="list-disc ps-5">{opt.matchReasonsAr.map((reason) => <li key={reason}><LtrText text={reason} /></li>)}</ul>
              <p className="text-sm text-ink-2">المقاعد المتاحة <NumberValue value={opt.seatsLeft} /> · مصدر الرقم — سجل المكتب</p>
              <Button variant="secondary" className="justify-self-start" disabled={busy} onClick={() => { void review(opt.officeId); }}>اختيار {offered.nameAr}</Button>
            </li>;
          })}
        </ul>
      </> : <EmptyState title="لا توجد مقاعد متاحة الآن" action={<ButtonLink href="/help">اطلب مساعدة</ButtonLink>} />}
      {busy && <p role="status">جارٍ إعداد بيان الساعات</p>}
      {error && <p role="alert" className="text-zone-red">{error}</p>}
    </Sheet>
  </>;
}

export default function RelocatePage() {
  return <CasePage title="الانتقال إلى مكتب تدريب">{(c) => <Relocate key={c.id} c={c} />}</CasePage>;
}
