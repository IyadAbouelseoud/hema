"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Check, ChevronDown, Send } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { OFFICES } from "@/lib/data/seed";
import {
  REPORT_STATUS_LABEL, SESSION_CHECK_LABEL, SESSION_ROLE_LABEL, addMonths, dateLabel, monthKey, monthLabel,
} from "@/lib/domain/rules";
import type { MonthlyReport, ReportStatus, SessionCheck, SessionClaim, Thread } from "@/lib/domain/types";
import { useCorrespondence } from "@/components/messages";
import { threadMessages } from "@/lib/threads";
import { Avatar, CHECK_TONE, Chip, EmptyState, Explain, PageHeader, REPORT_TONE, Section, Stat } from "@/components/ui";

type Item = { r: MonthlyReport; s: SessionClaim };
interface Group { traineeId: string; name: string; office: string; items: Item[]; thread?: Thread }

export default function AuthorityReports() {
  const account = useAccount()!;
  const { reports, trainees, threads, updateSessions, log } = useStore();
  const c = useCorrespondence(account);
  const now = appNow();
  const month = addMonths(monthKey(now), -1);
  const [flash, setFlash] = useState("");
  const name = (id: string) => trainees.find((t) => t.id === id)?.name ?? "";
  const officeOf = (id: string) => OFFICES.find((o) => o.id === trainees.find((t) => t.id === id)?.officeId)?.name ?? "";

  const queue = reports.filter((r) => r.status !== "draft")
    .flatMap((r) => r.sessions.filter((x) => x.check === "review" || x.check === "unavailable").map((x) => ({ r, s: x })))
    .sort((a, b) => a.s.date.localeCompare(b.s.date));
  const groups: Group[] = [...new Set(queue.map((q) => q.r.traineeId))].map((traineeId) => ({
    traineeId, name: name(traineeId), office: officeOf(traineeId), items: queue.filter((q) => q.r.traineeId === traineeId),
    thread: threads.find((th) => th.kind === "evidence" && th.traineeId === traineeId && th.status !== "closed"),
  })).sort((a, b) => Number(!!a.thread) - Number(!!b.thread) || b.items.length - a.items.length);
  const all = reports.flatMap((r) => r.sessions).filter((s) => s.check);
  const mix = (["confirmed", "review", "unavailable"] as SessionCheck[]).map((c) => ({ c, n: all.filter((s) => s.check === c).length }));
  const training = trainees.filter((t) => t.stage === "training");
  const thisMonth = training.map((t) => ({ t, r: reports.find((r) => r.traineeId === t.id && r.month === month && r.status !== "draft") }));

  const request = (g: Group, items: Item[]) => {
    c.requestEvidence(g.traineeId, items.map(({ r, s: x }) => ({ reportId: r.id, sessionId: x.id })));
    setFlash(`أُرسل طلب إثبات واحد يشمل ${items.length} ${items.length <= 10 ? "جلسات" : "جلسة"} إلى ${g.name} ومشرفه. يصلك الرد في المراسلات.`);
  };
  const confirm = (g: Group, items: Item[]) => {
    updateSessions(items.map(({ r, s: x }) => ({ reportId: r.id, sessionId: x.id, patch: { check: "confirmed" as const, checkNote: `أكّدها ${account.name} بعد المراجعة (${dateLabel(now.toISOString())}).` } })));
    void log({ actor: account.name, role: "authority", action: "تأكيد حضور جلسات يدويًا", refId: g.traineeId, payload: { n: items.length } });
    setFlash(`أُكّد حضور ${items.length} ${items.length <= 10 ? "جلسات" : "جلسة"} لـ${g.name}. تُحتسب في خطته.`);
  };

  return (
    <div>
      <PageHeader title="التقارير والتحقق" purpose="جلسات تنتظر قرار مختص" />

      <div className="kpis" style={{ "--n": 3 } as React.CSSProperties}>
        {mix.map((m) => <Stat key={m.c} label={SESSION_CHECK_LABEL[m.c]} value={m.n} tone={m.c === "review" ? "warn" : undefined} source="جلسات في التقارير المرسلة · المصدر: ناجز" />)}
      </div>

      <Section title="ملفات تنتظر قرارك" count={groups.length} hint="جلسات كل متدرب في ملف واحد. طلب واحد يصل إلى المتدرب ومشرفه معًا."
        action={<Explain term="تحتاج مراجعة">سجل الجلسة موجود في ناجز لكن تاريخه أو صفة المتدرب تختلف عمّا ورد في التقرير. «بيانات التحقق غير متاحة» تعني أن ناجز لا يسجّل الحضور بالاسم (مثل المستمع). لا يُرفض أيٌّ منهما؛ القرار لك بعد الإثبات.</Explain>}>
        {flash && <p role="status" className="mb-3 flex items-center gap-2 rounded-ui bg-ok-wash p-3 font-semibold text-ok"><Check size={18} aria-hidden="true" /> {flash}</p>}
        {groups.length === 0 ? <EmptyState title="لا جلسات بانتظار قرار" body="كل الجلسات المرسلة مؤكدة من ناجز أو بقرار مختص." /> : (
          <ul className="flex flex-col gap-3">
            {groups.map((g) => <TraineeFile key={g.traineeId} g={g} onRequest={request} onConfirm={confirm} />)}
          </ul>
        )}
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
        <p className="mt-2 text-[13px] text-ink-3">المصدر: مِراس (التقارير) وناجز (الجلسات).</p>
      </Section>
    </div>
  );
}

const plural = (n: number) => (n <= 10 ? "جلسات" : "جلسة");

/** One trainee's unverified sessions as a single file: the pattern first, one request for all, details on demand. */
function TraineeFile({ g, onRequest, onConfirm }: { g: Group; onRequest: (g: Group, items: Item[]) => void; onConfirm: (g: Group, items: Item[]) => void }) {
  const messages = useStore((s) => s.messages);
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const pending = g.items.filter((q) => !q.s.evidenceThreadId);
  const asked = g.items.filter((q) => q.s.evidenceThreadId);
  const byCheck = (["review", "unavailable"] as SessionCheck[]).map((k) => ({ k, n: g.items.filter((q) => q.s.check === k).length })).filter((x) => x.n);
  const roles = [...new Set(g.items.map((q) => SESSION_ROLE_LABEL[q.s.role]))];
  const notes = Object.entries(g.items.reduce<Record<string, number>>((a, q) => ({ ...a, [q.s.checkNote ?? ""]: (a[q.s.checkNote ?? ""] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
  const months = g.items.map((q) => q.r.month).sort();
  const answered = g.thread && threadMessages(g.thread, messages).some((m) => m.role !== "authority");
  const sel = g.items.filter((q) => picked.includes(q.s.id));
  const attested = g.items.filter((q) => q.s.attestedBy).length;
  return (
    <li className="card overflow-hidden">
      <div className="flex flex-wrap items-start gap-3 p-4">
        <Avatar name={g.name} size={40} />
        <div className="min-w-0 flex-1">
          <p className="font-bold">{g.name} <span className="font-normal text-ink-2">· {g.office}</span></p>
          <p className="text-[13px] text-ink-3"><span className="num">{g.items.length}</span> {plural(g.items.length)} في <span className="num">{new Set(months).size}</span> تقريرًا · من {monthLabel(months[0])} إلى {monthLabel(months.at(-1)!)}</p>
          <p className="mt-2 flex flex-wrap items-center gap-1.5">
            {byCheck.map((x) => <Chip key={x.k} tone={CHECK_TONE[x.k]}><span className="num">{x.n}</span> {SESSION_CHECK_LABEL[x.k]}</Chip>)}
            <Chip>بصفة {roles.join(" و")}</Chip>
            {attested > 0 && <Chip tone="info"><span className="num">{attested}</span> بإقرار المشرف</Chip>}
          </p>
          <p className="mt-2 rounded-ui bg-bg px-3 py-2 text-[13px] text-ink-2"><span className="font-semibold text-ink">نتيجة التحقق المتكررة: </span>{notes[0]?.[0]}{notes.length > 1 ? ` (و${notes.length - 1} نتيجة أخرى)` : ""}</p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:flex-col sm:items-stretch">
          {g.thread ? (
            <Link href={`/authority/messages?t=${g.thread.id}`} className={`btn ${answered ? "btn-primary" : "btn-secondary"}`}>{answered ? "وصل الإثبات: راجعه" : "طلب الإثبات مرسل"} <ArrowLeft size={16} aria-hidden="true" /></Link>
          ) : pending.length > 0 && (
            <button type="button" className="btn btn-primary" onClick={() => onRequest(g, pending)}><Send size={16} aria-hidden="true" /> اطلب إثباتًا للكل <span className="num">({pending.length})</span></button>
          )}
          <button type="button" className="btn btn-quiet" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "أخفِ الجلسات" : "اعرض الجلسات"} <ChevronDown size={16} className={`transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" /></button>
        </div>
      </div>
      {g.thread && <p className="border-t border-line-soft bg-info-wash/50 px-4 py-2 text-[12.5px] text-ink-2">طلب إثبات بتاريخ {dateLabel(g.thread.createdAt)} يشمل <span className="num">{asked.length}</span> {plural(asked.length)} · {answered ? "وصل رد، والقرار لك" : `الرد مطلوب قبل ${dateLabel(g.thread.dueAt ?? g.thread.createdAt)}`}</p>}
      {open && (
        <div className="border-t border-line">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-bg px-4 py-2 text-[13px]">
            <label className="flex items-center gap-2 font-semibold"><input type="checkbox" className="size-4" checked={sel.length === g.items.length} onChange={(e) => setPicked(e.target.checked ? g.items.map((q) => q.s.id) : [])} /> تحديد الكل</label>
            <span className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-secondary btn-sm" disabled={!sel.length} onClick={() => { onConfirm(g, sel); setPicked([]); }}>أكّد المحدد{sel.length ? <span className="num"> ({sel.length})</span> : ""}</button>
              {!g.thread && <button type="button" className="btn btn-quiet btn-sm" disabled={!sel.length} onClick={() => { onRequest(g, sel); setPicked([]); }}>اطلب إثباتًا للمحدد</button>}
            </span>
          </div>
          <div className="max-h-96 overflow-auto">
            <table className="dtable">
              <caption className="sr-only">جلسات {g.name} بانتظار قرار</caption>
              <thead className="sticky top-0"><tr><th scope="col"><span className="sr-only">تحديد</span></th><th scope="col">رقم ناجز</th><th scope="col">التاريخ</th><th scope="col" className="hide-sm">المحكمة</th><th scope="col" className="hide-sm">التقرير</th><th scope="col">الحالة</th></tr></thead>
              <tbody>
                {g.items.map(({ r, s: x }) => (
                  <tr key={x.id}>
                    <td><input type="checkbox" className="size-4" aria-label={`تحديد ${x.najizRef}`} checked={picked.includes(x.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, x.id] : picked.filter((y) => y !== x.id))} /></td>
                    <td><span className="num" dir="ltr">{x.najizRef}</span></td>
                    <td className="num whitespace-nowrap">{dateLabel(x.date)}</td>
                    <td className="hide-sm text-ink-2">{x.court} · {SESSION_ROLE_LABEL[x.role]}</td>
                    <td className="hide-sm text-ink-2">{monthLabel(r.month)} · {REPORT_STATUS_LABEL[r.status]}</td>
                    <td>{x.check && <Chip tone={CHECK_TONE[x.check]}>{SESSION_CHECK_LABEL[x.check]}</Chip>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </li>
  );
}
