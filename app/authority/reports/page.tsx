"use client";
import { useState } from "react";
import { Check } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { OFFICES, PLANS } from "@/lib/data/seed";
import {
  REPORT_STATUS_LABEL, SESSION_CHECK_LABEL, SESSION_ROLE_LABEL, addMonths, dateLabel, monthKey, monthLabel,
} from "@/lib/domain/rules";
import type { ReportStatus, SessionCheck } from "@/lib/domain/types";
import { CHECK_TONE, Chip, EmptyState, Explain, PageHeader, REPORT_TONE, Section, Stat } from "@/components/ui";

const PAGE = 6;

export default function AuthorityReports() {
  const account = useAccount()!;
  const { reports, trainees, updateSession, log } = useStore();
  const now = appNow();
  const month = addMonths(monthKey(now), -1);
  const [shown, setShown] = useState(PAGE);
  const [flash, setFlash] = useState("");
  const name = (id: string) => trainees.find((t) => t.id === id)?.name ?? "";
  const officeOf = (id: string) => OFFICES.find((o) => o.id === trainees.find((t) => t.id === id)?.officeId)?.name ?? "";

  const queue = reports.filter((r) => r.status !== "draft")
    .flatMap((r) => r.sessions.filter((s) => s.check === "review" || s.check === "unavailable").map((s) => ({ r, s })))
    .sort((a, b) => b.s.date.localeCompare(a.s.date));
  const all = reports.flatMap((r) => r.sessions).filter((s) => s.check);
  const mix = (["confirmed", "review", "unavailable"] as SessionCheck[]).map((c) => ({ c, n: all.filter((s) => s.check === c).length }));
  const training = trainees.filter((t) => t.stage === "training");
  const thisMonth = training.map((t) => ({ t, r: reports.find((r) => r.traineeId === t.id && r.month === month && r.status !== "draft") }));

  const decide = (reportId: string, sessionId: string, confirm: boolean, who: string) => {
    updateSession(reportId, sessionId, confirm
      ? { check: "confirmed", checkNote: `أكّدها ${account.name} بعد مراجعة توضيح المتدرب (${dateLabel(now.toISOString())}).` }
      : { checkNote: `طلب ${account.name} إثباتًا إضافيًا من المتدرب أو مشرفه.` });
    void log({ actor: account.name, role: "authority", action: confirm ? "تأكيد حضور جلسة يدويًا" : "طلب إثبات لجلسة", refId: sessionId, payload: { reportId } });
    setFlash(confirm ? `أُكّد الحضور في تقرير ${who}. يُحتسب في خطته.` : `طُلب إثبات من ${who}. تبقى الجلسة كما هي حتى يصل.`);
  };

  return (
    <div>
      <PageHeader title="التقارير والتحقق" purpose="جلسات لم يؤكدها ناجز تلقائيًا تنتظر قرار مختص. لا تُرفض جلسة بسبب غياب البيانات؛ اقرأ التوضيح ثم قرّر." />

      <div className="grid gap-3 sm:grid-cols-3">
        {mix.map((m) => <Stat key={m.c} label={SESSION_CHECK_LABEL[m.c]} value={m.n} tone={m.c === "review" ? "warn" : undefined} source="جلسات في التقارير المرسلة · المصدر: ناجز" />)}
      </div>

      <Section title={`بانتظار قرارك (${queue.length})`} hint="الأحدث أولًا."
        action={<Explain term="تحتاج مراجعة">سجل الجلسة موجود في ناجز لكن تاريخه أو صفة المتدرب تختلف عمّا ورد في التقرير. قد يكون خطأ إدخال؛ القرار لك.</Explain>}>
        {flash && <p role="status" className="mb-3 flex items-center gap-2 rounded-ui bg-ok-wash p-3 font-semibold text-ok"><Check size={18} aria-hidden="true" /> {flash}</p>}
        {queue.length === 0 ? <EmptyState title="لا جلسات بانتظار قرار" body="كل الجلسات المرسلة مؤكدة من ناجز أو بقرار مختص." /> : (
          <ul className="flex flex-col gap-3">
            {queue.slice(0, shown).map(({ r, s }) => {
              const item = PLANS[0].items.find((i) => i.id === s.planItemId)?.title;
              return (
                <li key={`${r.id}-${s.id}`} className="card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-bold">{name(r.traineeId)} <span className="font-normal text-ink-2">· {officeOf(r.traineeId)}</span></p>
                      <p className="text-[14px] text-ink-2"><span className="num" dir="ltr">{s.najizRef}</span> · {s.court} · {dateLabel(s.date)} · {SESSION_ROLE_LABEL[s.role]} · يُحتسب في: {item}</p>
                    </div>
                    {s.check && <Chip tone={CHECK_TONE[s.check]}>{SESSION_CHECK_LABEL[s.check]}</Chip>}
                  </div>
                  <p className="mt-2 text-[14px]"><span className="text-ink-3">نتيجة التحقق: </span>{s.checkNote}</p>
                  <p className="mt-1 text-[14px]"><span className="text-ink-3">توضيح المتدرب: </span>{s.clarification || "لم يُضف توضيح."}</p>
                  <p className="mt-1 text-[13px] text-ink-3">تقرير {monthLabel(r.month)} · {REPORT_STATUS_LABEL[r.status]}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" className="btn btn-secondary border-primary text-primary" onClick={() => decide(r.id, s.id, true, name(r.traineeId))}>أكّد الحضور</button>
                    <button type="button" className="btn btn-quiet" onClick={() => decide(r.id, s.id, false, name(r.traineeId))}>اطلب إثباتًا</button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {queue.length > shown && <button type="button" className="btn btn-secondary mt-3" onClick={() => setShown(shown + PAGE)}>اعرض المزيد ({queue.length - shown})</button>}
      </Section>

      <Section title={`تقارير ${monthLabel(month)}`} hint="موعد الإرسال العاشر من الشهر التالي. المتأخر يظهر في التصعيد.">
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[520px] text-[14px]">
            <thead className="border-b border-line bg-bg text-ink-2">
              <tr><th className="p-3 text-start font-semibold">المتدرب</th><th className="p-3 text-start font-semibold">المكتب</th><th className="p-3 text-start font-semibold">الحالة</th><th className="p-3 text-start font-semibold">الجلسات المؤكدة</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {thisMonth.map(({ t, r }) => (
                <tr key={t.id}>
                  <td className="p-3 font-semibold">{t.name}</td>
                  <td className="p-3">{officeOf(t.id)}</td>
                  <td className="p-3">{r ? <Chip tone={REPORT_TONE[r.status as ReportStatus]}>{REPORT_STATUS_LABEL[r.status]}</Chip> : <Chip>لم يصل بعد</Chip>}</td>
                  <td className="p-3">{r ? <span className="num">{r.sessions.filter((s) => s.check === "confirmed").length} / {r.sessions.length}</span> : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[13px] text-ink-3">المصدر: بُنيان (التقارير) وناجز (الجلسات).</p>
      </Section>
    </div>
  );
}
