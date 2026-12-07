"use client";
// Correspondence between the authority, the trainee and the office. One component for every portal:
// each party sees the same thread, answers in its own form, and the authority decides on what it received.
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, Check, FileText, Gavel, Inbox as InboxIcon, PhoneCall, Send } from "lucide-react";
import type { Account, Message, Thread } from "@/lib/domain/types";
import { useStore } from "@/lib/store";
import { appNow } from "@/lib/session";
import { INSPECTION_CHECKLIST, OFFICES, SUPERVISORS } from "@/lib/data/seed";
import {
  EVIDENCE_TYPES, JUSTIFY_DAYS, JUSTIFY_REASONS, THREAD_KIND_LABEL, dateLabel, escalation, isoDay, monthLabel, riskScore,
} from "@/lib/domain/rules";
import { awaiting, threadMessages } from "@/lib/threads";
import { visibleThreads } from "@/components/shell/badges";
import { Avatar, Chip, EmptyState, type Tone } from "@/components/ui";
import { AttachmentChips, Attachments, useAttachmentCount } from "@/components/attachments";

const uid = () => Math.random().toString(36).slice(2, 8);
const time = (iso: string) => `${dateLabel(iso)} · ${new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" })}`;

const KIND_WORD: Record<Message["kind"], string> = {
  message: "رسالة", request: "طلب", justification: "تبرير المتدرب", statement: "إفادة المكتب", evidence: "إثبات", call: "مكالمة مسجّلة", decision: "قرار",
};
const ROLE_WORD = { authority: "الهيئة", office: "المكتب", trainee: "المتدرب", inspector: "المفتش" } as const;
const ROLE_EDGE = { authority: "var(--color-brick)", office: "var(--color-ink-2)", trainee: "var(--color-primary)", inspector: "var(--color-info)" } as const;
const KIND_TONE: Record<Thread["kind"], Tone> = { justification: "warn", evidence: "info", agreement: "brick", general: "neutral" };

/** Actions shared by the pages that start or answer a thread. */
export function useCorrespondence(account: Account) {
  const s = useStore();
  const now = appNow();

  const requestJustification = (traineeId: string, months: string[]) => {
    const t = s.trainees.find((x) => x.id === traineeId)!;
    const id = `th-${uid()}`;
    const at = now.toISOString();
    const due = isoDay(new Date(now.getTime() + JUSTIFY_DAYS * 864e5));
    const list = months.map(monthLabel).join("، ");
    s.addThread({ id, kind: "justification", subject: `تبرير التقارير الناقصة: ${list}`, traineeId, officeId: t.officeId, parties: ["trainee", "office"], createdAt: at, createdBy: account.name, dueAt: due, refIds: months, status: "open" },
      { id: `m-${uid()}`, threadId: id, from: account.name, role: "authority", at, kind: "request",
        body: `لم يصل ${months.length === 1 ? "تقرير" : "تقارير"} ${list}. نطلب من المتدرب ومن المكتب توضيح السبب قبل ${dateLabel(due)}. التبرير يوقف التصعيد، ولا يُحذف شيء من السجل.` });
    void s.log({ actor: account.name, role: "authority", action: "طلب تبرير من المتدرب والمكتب", refId: id, payload: { traineeId, months } });
    return id;
  };

  const requestEvidence = (traineeId: string, sessions: { reportId: string; sessionId: string }[]) => {
    const t = s.trainees.find((x) => x.id === traineeId)!;
    const id = `th-${uid()}`;
    const at = now.toISOString();
    const due = isoDay(new Date(now.getTime() + JUSTIFY_DAYS * 864e5));
    s.addThread({ id, kind: "evidence", subject: `إثبات حضور ${sessions.length} ${sessions.length === 1 ? "جلسة" : sessions.length <= 10 ? "جلسات" : "جلسة"}`, traineeId, officeId: t.officeId, parties: ["trainee", "office"], createdAt: at, createdBy: account.name, dueAt: due, refIds: sessions.map((x) => x.sessionId), status: "open" },
      { id: `m-${uid()}`, threadId: id, from: account.name, role: "authority", at, kind: "request",
        body: `لا يظهر في ناجز ما يؤكد حضور ${sessions.length} ${sessions.length <= 10 ? "جلسات" : "جلسة"} في تقارير ${t.name}. أرفقوا إفادة حضور من الدائرة أو إقرار المشرف أو محضر الجلسة قبل ${dateLabel(due)}. تبقى الجلسات في التقارير كما هي حتى تصل الإفادة.` });
    s.updateSessions(sessions.map((x) => ({ ...x, patch: { evidenceThreadId: id } })));
    void s.log({ actor: account.name, role: "authority", action: "طلب إثبات لجلسات متدرب في طلب واحد", refId: id, payload: { traineeId, n: sessions.length } });
    return id;
  };

  /** Sessions an evidence thread covers, with the report each sits in. */
  const sessionsOf = (th: Thread) => s.reports.flatMap((r) => r.sessions.filter((x) => th.refIds?.includes(x.id)).map((x) => ({ reportId: r.id, sessionId: x.id, s: x })));

  const reply = (th: Thread, body: string, kind: Message["kind"], reason?: string, attachment?: string, id = `m-${uid()}`) => {
    const at = now.toISOString();
    s.addMessage({ id, threadId: th.id, from: account.name, role: account.role, at, body, kind, reason, attachment });
    if (account.role !== "authority") s.updateThread(th.id, { status: "answered" });
    // A trainee's answer is contact: it stops the count of silent months. A justification also pauses the ladder.
    if (account.role === "trainee" && th.traineeId) {
      s.addContact({ traineeId: th.traineeId, at, channel: "message" });
      if (kind === "justification") {
        const months = th.refIds?.length ? th.refIds : escalation(s.trainees.find((x) => x.id === th.traineeId)!, s.reports, s.justifications, s.contacts, now).missing;
        months.forEach((m) => s.addJustification({ id: `j-${uid()}`, traineeId: th.traineeId!, month: m, text: `${reason ?? ""}: ${body}`, at }));
      }
    }
    // A supervisor's attestation is recorded on each session. The Najiz check state never changes by itself.
    if (account.role === "office" && kind === "evidence" && reason === "إقرار المشرف بالحضور") {
      s.updateSessions(sessionsOf(th).map(({ reportId, sessionId }) => ({ reportId, sessionId, patch: { attestedBy: account.name } })));
    }
    void s.log({ actor: account.name, role: account.role, action: `${KIND_WORD[kind]} في «${th.subject}»`, refId: th.id, payload: { reason, attachment } });
  };

  const decide = (th: Thread, action: NonNullable<Thread["decision"]>["action"], note?: string) => {
    const at = now.toISOString();
    const words = { accept: "قبول التبرير وإيقاف التصعيد", visit: "إسناد زيارة ميدانية للمكتب", more_info: "طلب توضيح إضافي", close: "إغلاق الطلب" } as const;
    if (th.kind === "evidence" && action === "accept") {
      s.updateSessions(sessionsOf(th).map(({ reportId, sessionId }) => ({ reportId, sessionId, patch: { check: "confirmed" as const, checkNote: `أكّدها ${account.name} بعد مراجعة الإثبات المرفق (${dateLabel(at)}).` } })));
    }
    if (action === "visit" && th.officeId) {
      const office = OFFICES.find((o) => o.id === th.officeId)!;
      const score = riskScore({ office, trainees: s.trainees, reports: s.reports, justifications: s.justifications, contacts: s.contacts, inspections: s.inspections, now }).score;
      const id = `v-${uid()}`;
      s.addInspection({ id, officeId: office.id, inspectorId: "insp-1", reason: `${th.subject}${note ? `: ${note}` : ""}`, riskAtAssign: score, date: isoDay(now), status: "scheduled", checklist: INSPECTION_CHECKLIST.map((q, i) => ({ id: `q${i + 1}`, question: q })) });
    }
    s.addMessage({ id: `m-${uid()}`, threadId: th.id, from: account.name, role: "authority", at, kind: action === "more_info" ? "request" : "decision",
      body: action === "more_info" ? (note || "نحتاج توضيحًا إضافيًا قبل القرار.") : `${th.kind === "evidence" && action === "accept" ? "تأكيد الجلسات بعد مراجعة الإثبات" : words[action]}.${note ? ` ${note}` : ""}` });
    s.updateThread(th.id, action === "more_info" ? { status: "open" } : { status: "closed", decision: { by: account.name, at, action, note } });
    void s.log({ actor: account.name, role: "authority", action: words[action], refId: th.id, payload: { note } });
  };

  const logCall = (th: Thread, withWhom: "trainee" | "office", answered: boolean, note: string) => {
    const at = now.toISOString();
    const who = withWhom === "trainee" ? s.trainees.find((x) => x.id === th.traineeId)?.name : OFFICES.find((o) => o.id === th.officeId)?.name;
    s.addMessage({ id: `m-${uid()}`, threadId: th.id, from: account.name, role: "authority", at, kind: "call", body: `${answered ? "اتصال مع" : "اتصال دون رد:"} ${who}. ${note}`.trim() });
    if (answered && withWhom === "trainee" && th.traineeId) s.addContact({ traineeId: th.traineeId, at, channel: "call" });
    void s.log({ actor: account.name, role: "authority", action: "تسجيل مكالمة", refId: th.id, payload: { withWhom, answered } });
  };

  return { requestJustification, requestEvidence, reply, decide, logCall, sessionsOf };
}

/** The whole correspondence page: list on one side, the open thread on the other. */
export function Inbox({ account, selected, hrefFor }: { account: Account; selected?: string; hrefFor: (id: string) => string }) {
  const s = useStore();
  const [filter, setFilter] = useState<"waiting" | "all">("waiting");
  const all = visibleThreads(account, s).map((t) => ({ t, msgs: threadMessages(t, s.messages), wait: awaiting(t, s.messages, account.role) }))
    .sort((a, b) => (b.msgs.at(-1)?.at ?? b.t.createdAt).localeCompare(a.msgs.at(-1)?.at ?? a.t.createdAt));
  const waitingN = all.filter((x) => x.wait).length;
  const list = filter === "waiting" && waitingN ? all.filter((x) => x.wait) : all;
  const open = all.find((x) => x.t.id === selected)?.t;
  const name = (id?: string) => s.trainees.find((x) => x.id === id)?.name;

  if (!all.length) return <EmptyState title="لا مراسلات" body="تظهر هنا طلبات الهيئة وردودك عليها، وكل رسالة تخص تدريبك." />;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
      <div className={`min-w-0 ${open ? "hidden lg:block" : ""}`}>
        <div className="seg mb-3" role="group" aria-label="تصفية">
          <button type="button" aria-pressed={filter === "waiting"} onClick={() => setFilter("waiting")}>بانتظارك <span className="num">{waitingN}</span></button>
          <button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>الكل <span className="num">{all.length}</span></button>
        </div>
        <ul className="card divide-y divide-line-soft overflow-hidden">
          {list.map(({ t, msgs, wait }) => {
            const last = msgs.at(-1);
            const on = t.id === selected;
            return (
              <li key={t.id}>
                <Link href={hrefFor(t.id)} aria-current={on ? "true" : undefined}
                  className={`relative block px-4 py-3 ${on ? "bg-primary-wash" : "hover:bg-bg"} ${on ? "before:absolute before:inset-y-0 before:start-0 before:w-[3px] before:bg-primary" : ""}`}>
                  <span className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-1.5">
                      {wait && <span className="size-2 shrink-0 rounded-full bg-brick" aria-label="بانتظار ردك" />}
                      <span className={`truncate text-[14px] ${wait ? "font-bold" : "font-semibold"}`}>{account.role === "authority" ? name(t.traineeId) : t.subject}</span>
                    </span>
                    <span className="num shrink-0 text-[11.5px] text-ink-3">{dateLabel(last?.at ?? t.createdAt).replace(/ \d{4}$/, "")}</span>
                  </span>
                  {account.role === "authority" && <span className="block truncate text-[12.5px] font-semibold text-ink-2">{t.subject}</span>}
                  <span className="mt-0.5 block truncate text-[12.5px] text-ink-3">{last ? `${last.from}: ${last.body}` : ""}</span>
                  <span className="mt-1.5 flex flex-wrap gap-1.5"><Chip tone={KIND_TONE[t.kind]}>{THREAD_KIND_LABEL[t.kind]}</Chip>{t.status === "closed" && <Chip tone="ok">مغلق</Chip>}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      <div className={`min-w-0 ${open ? "" : "hidden lg:block"}`}>
        {open ? <ThreadView account={account} thread={open} back={hrefFor("")} /> : (
          <div className="card grid min-h-72 place-items-center p-8 text-center text-ink-3">
            <span><InboxIcon size={28} strokeWidth={1.5} className="mx-auto mb-2" aria-hidden="true" />اختر مراسلة من القائمة</span>
          </div>
        )}
      </div>
    </div>
  );
}

/** One thread: the record of what each party said, then the form for whoever moves next. */
export function ThreadView({ account, thread, back, embedded = false }: { account: Account; thread: Thread; back?: string; embedded?: boolean }) {
  const s = useStore();
  const c = useCorrespondence(account);
  const msgs = threadMessages(thread, s.messages);
  const t = s.trainees.find((x) => x.id === thread.traineeId);
  const office = OFFICES.find((o) => o.id === thread.officeId);
  const sessions = thread.kind === "evidence" ? c.sessionsOf(thread) : [];
  const wait = awaiting(thread, s.messages, account.role);

  return (
    <section className={embedded ? "" : "card overflow-hidden"} aria-label={thread.subject}>
      {!embedded && (
        <header className="border-b border-line px-5 py-4">
          {back !== undefined && <Link href={back} className="mb-1 inline-flex items-center gap-1 text-[13px] font-semibold text-primary lg:hidden">كل المراسلات</Link>}
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[17px] font-bold">{thread.subject}</p>
              <p className="text-[12.5px] text-ink-3">{t?.name}{office ? ` · ${office.name}` : ""} · بدأها {thread.createdBy} {dateLabel(thread.createdAt)}{thread.dueAt && thread.status !== "closed" ? ` · الرد قبل ${dateLabel(thread.dueAt)}` : ""}</p>
            </div>
            <span className="flex gap-1.5"><Chip tone={KIND_TONE[thread.kind]}>{THREAD_KIND_LABEL[thread.kind]}</Chip>{thread.status === "closed" ? <Chip tone="ok">مغلق</Chip> : wait ? <Chip tone="brick">بانتظارك</Chip> : <Chip>بانتظار الطرف الآخر</Chip>}</span>
          </div>
          {account.role === "authority" && t && <Link href={`/authority/escalations/${t.id}`} className="mt-2 inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline">ملف متابعة {t.name} <ArrowLeft size={14} aria-hidden="true" /></Link>}
        </header>
      )}

      {sessions.length > 0 && (
        <details className="border-b border-line bg-bg/60 px-5 py-3 text-[13px]">
          <summary className="cursor-pointer font-semibold"><span className="num">{sessions.length}</span> جلسة يشملها الطلب · <span className="num">{sessions.filter((x) => x.s.check === "confirmed").length}</span> مؤكدة{sessions.some((x) => x.s.attestedBy) ? ` · أقرّ بها ${sessions.find((x) => x.s.attestedBy)?.s.attestedBy}` : ""}</summary>
          <ul className="mt-2 grid gap-1 sm:grid-cols-2">
            {sessions.map(({ s: x }) => <li key={x.id} className="flex justify-between gap-2 border-b border-dashed border-line py-1"><span className="num" dir="ltr">{x.najizRef}</span><span>{dateLabel(x.date)}{x.check === "confirmed" ? " · مؤكدة" : ""}</span></li>)}
          </ul>
        </details>
      )}

      <ol className={`flex flex-col gap-3 ${embedded ? "" : "px-5 py-4"}`}>
        {msgs.map((m) => (
          <li key={m.id} className={`card-edge rounded-ui border border-line bg-surface p-3.5 ${m.kind === "call" ? "bg-bg" : ""}`} style={{ "--edge": ROLE_EDGE[m.role] } as React.CSSProperties}>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px]">
              {m.kind === "call" ? <PhoneCall size={14} className="text-ink-3" aria-hidden="true" /> : m.kind === "decision" ? <Gavel size={14} className="text-brick" aria-hidden="true" /> : <Avatar name={m.from} size={22} />}
              <span className="font-bold text-ink">{m.from}</span>
              <span className="text-ink-3">{ROLE_WORD[m.role]}</span>
              <span className="rounded-[4px] bg-line-soft px-1.5 font-semibold text-ink-2">{KIND_WORD[m.kind]}{m.reason ? `: ${m.reason}` : ""}</span>
              <span className="num ms-auto text-ink-3">{time(m.at)}</span>
            </p>
            <p className="mt-1.5 whitespace-pre-line text-[14px] leading-relaxed">{m.body}</p>
            {m.kind === "evidence" && account.role === "authority"
              ? <div className="mt-3"><Attachments refId={`message:${m.id}`} account={account} canReview title="ملف الإثبات" emptyText={m.attachment ? `${m.attachment} (لم يُرفع في هذا المتصفح)` : "بلا ملف: إقرار المشرف."} /></div>
              : <MessageFiles m={m} />}
          </li>
        ))}
      </ol>

      {thread.status !== "closed" && (
        <div className={`border-t border-line bg-bg/50 ${embedded ? "mt-4 rounded-ui border p-4" : "px-5 py-4"}`}>
          {account.role === "authority" ? <AuthorityActions account={account} thread={thread} /> : <PartyForm account={account} thread={thread} />}
        </div>
      )}
      {thread.decision && <p className={`${embedded ? "mt-3" : "border-t border-line px-5 py-3"} flex items-center gap-2 text-[13px] font-semibold text-ok`}><Check size={16} aria-hidden="true" /> {thread.decision.by} · {dateLabel(thread.decision.at)}</p>}
    </section>
  );
}

/** The trainee's or the office's answer. The form follows what was asked. */
function PartyForm({ account, thread }: { account: Account; thread: Thread }) {
  const c = useCorrespondence(account);
  const [reason, setReason] = useState("");
  const [body, setBody] = useState("");
  const [file, setFile] = useState("");
  const [msgId, setMsgId] = useState(() => `m-${uid()}`);
  const [sent, setSent] = useState(false);
  const trainee = account.role === "trainee";
  const kind: Message["kind"] = thread.kind === "justification" ? (trainee ? "justification" : "statement") : thread.kind === "evidence" ? "evidence" : "message";
  const reasons = thread.kind === "justification" && trainee ? JUSTIFY_REASONS : thread.kind === "evidence" ? (trainee ? EVIDENCE_TYPES.filter((x) => x !== "إقرار المشرف بالحضور") : EVIDENCE_TYPES) : [];
  const title = { justification: trainee ? "قدّم تبريرك" : "أضف إفادة المكتب", statement: "", evidence: "أرفق الإثبات", message: "ردّ", request: "", call: "", decision: "" }[kind];
  const needFile = kind === "evidence";
  const ok = body.trim().length > 3 && (!reasons.length || reason) && (!needFile || file || reason === "إقرار المشرف بالحضور");
  const submit = () => { c.reply(thread, body.trim(), kind, reason || undefined, file || undefined, msgId); setMsgId(`m-${uid()}`); setBody(""); setFile(""); setReason(""); setSent(true); };

  if (sent) return <p role="status" className="flex items-center gap-2 font-semibold text-ok"><Check size={18} aria-hidden="true" /> وصل ردك إلى الهيئة. ستصلك رسالة هنا عند القرار.</p>;
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (ok) submit(); }}>
      <p className="mb-2 font-bold">{title}</p>
      {reasons.length > 0 && (
        <fieldset className="mb-3">
          <legend className="mb-1.5 text-[13px] font-semibold text-ink-2">{thread.kind === "justification" ? "السبب" : "نوع الإثبات"}</legend>
          <div className="flex flex-wrap gap-2">
            {reasons.map((r) => <button key={r} type="button" className="pick" aria-pressed={reason === r} onClick={() => setReason(r)}>{reason === r && <Check size={14} aria-hidden="true" />}{r}</button>)}
          </div>
        </fieldset>
      )}
      <label className="block text-[13px] font-semibold text-ink-2">{kind === "statement" ? "ما يعرفه المكتب عن الانقطاع" : "التفاصيل"}
        <textarea className="field mt-1 min-h-24 py-2 text-[14px] font-normal text-ink" value={body} onChange={(e) => setBody(e.target.value)} /></label>
      <div className="mt-3"><Attachments refId={`message:${msgId}`} account={account} canUpload title={needFile ? "ملف الإثبات" : "ملفات مع الرد (اختيارية)"} hint={needFile ? "صورة محضر الجلسة أو خطاب المحكمة، PDF أو صورة حتى 15 MB" : undefined} onAttached={(a) => setFile(a.name)} /></div>
      <div className="mt-3 flex flex-wrap items-center justify-end gap-3">
        <button type="submit" className="btn btn-primary" disabled={!ok}><Send size={16} aria-hidden="true" /> أرسل</button>
      </div>
      {!ok && <p className="mt-2 text-[12.5px] text-ink-3">{reasons.length && !reason ? "اختر السبب، ثم اكتب التفاصيل." : needFile && !file && reason !== "إقرار المشرف بالحضور" ? "أرفق ملف الإثبات." : "اكتب التفاصيل."}</p>}
    </form>
  );
}

/** The authority reads both sides and decides. AI never decides; nothing here changes a status by itself. */
function AuthorityActions({ account, thread }: { account: Account; thread: Thread }) {
  const s = useStore();
  const c = useCorrespondence(account);
  const [note, setNote] = useState("");
  const [call, setCall] = useState(false);
  const [who, setWho] = useState<"trainee" | "office">("trainee");
  const [answered, setAnswered] = useState(true);
  const msgs = threadMessages(thread, s.messages);
  const fromTrainee = msgs.some((m) => m.role === "trainee");
  const fromOffice = msgs.some((m) => m.role === "office");
  const scheduled = s.inspections.some((i) => i.officeId === thread.officeId && i.status === "scheduled");
  const sup = useMemo(() => SUPERVISORS.find((x) => x.officeId === thread.officeId), [thread.officeId]);

  if (call) return (
    <div>
      <p className="mb-2 font-bold">سجّل مكالمة</p>
      <div className="flex flex-wrap gap-2">
        <div className="seg" role="group" aria-label="مع من">
          <button type="button" aria-pressed={who === "trainee"} onClick={() => setWho("trainee")}>المتدرب</button>
          <button type="button" aria-pressed={who === "office"} onClick={() => setWho("office")}>{sup ? `المشرف ${sup.name}` : "المكتب"}</button>
        </div>
        <div className="seg" role="group" aria-label="النتيجة">
          <button type="button" aria-pressed={answered} onClick={() => setAnswered(true)}>ردّ</button>
          <button type="button" aria-pressed={!answered} onClick={() => setAnswered(false)}>لم يرد</button>
        </div>
      </div>
      <label className="mt-3 block text-[13px] font-semibold text-ink-2">ملخص المكالمة<textarea className="field mt-1 min-h-20 py-2 font-normal text-ink" value={note} onChange={(e) => setNote(e.target.value)} /></label>
      <div className="mt-3 flex gap-2">
        <button type="button" className="btn btn-primary" disabled={answered && !note.trim()} onClick={() => { c.logCall(thread, who, answered, note.trim()); setNote(""); setCall(false); }}>احفظ في السجل</button>
        <button type="button" className="btn btn-quiet" onClick={() => setCall(false)}>إلغاء</button>
      </div>
      <p className="mt-2 text-[12.5px] text-ink-3">المكالمة التي يرد فيها المتدرب توقف عدّ أشهر الانقطاع، ولا تحذف التقارير الناقصة.</p>
    </div>
  );

  return (
    <div>
      <div className="mb-3 grid gap-2 text-[13px] sm:grid-cols-2">
        <p className={`flex items-center gap-2 rounded-ui border px-3 py-2 ${fromTrainee ? "border-ok/30 bg-ok-wash text-ok" : "border-line bg-surface text-ink-3"}`}>{fromTrainee ? <Check size={15} aria-hidden="true" /> : <span className="size-2 rounded-full bg-ink-3/50" />} {thread.kind === "evidence" ? "إثبات من المتدرب" : "تبرير المتدرب"}: {fromTrainee ? "وصل" : "لم يصل"}</p>
        <p className={`flex items-center gap-2 rounded-ui border px-3 py-2 ${fromOffice ? "border-ok/30 bg-ok-wash text-ok" : "border-line bg-surface text-ink-3"}`}>{fromOffice ? <Check size={15} aria-hidden="true" /> : <span className="size-2 rounded-full bg-ink-3/50" />} إفادة المكتب: {fromOffice ? "وصلت" : "لم تصل"}</p>
      </div>
      <label className="block text-[13px] font-semibold text-ink-2">ملاحظة مع القرار أو الطلب<textarea className="field mt-1 min-h-16 py-2 font-normal text-ink" value={note} onChange={(e) => setNote(e.target.value)}  /></label>
      <div className="mt-3 flex flex-wrap gap-2">
        {thread.kind === "justification" && <>
          <button type="button" className="btn btn-primary" disabled={!fromTrainee} onClick={() => c.decide(thread, "accept", note)}>اقبل التبرير</button>
          <button type="button" className="btn btn-secondary" disabled={scheduled} onClick={() => c.decide(thread, "visit", note)}>{scheduled ? "زيارة مجدولة للمكتب" : "أسند زيارة للمكتب"}</button>
        </>}
        {thread.kind === "evidence" && <button type="button" className="btn btn-primary" disabled={!fromTrainee && !fromOffice} onClick={() => c.decide(thread, "accept", note)}>أكّد الجلسات</button>}
        <button type="button" className="btn btn-secondary" disabled={!note.trim()} onClick={() => { c.decide(thread, "more_info", note); setNote(""); }}>اطلب توضيحًا</button>
        <button type="button" className="btn btn-quiet" onClick={() => setCall(true)}><PhoneCall size={15} aria-hidden="true" /> سجّل مكالمة</button>
        <button type="button" className="btn btn-quiet" onClick={() => c.decide(thread, "close", note)}>أغلق</button>
      </div>
      {thread.kind === "justification" && !fromTrainee && <p className="mt-2 text-[12.5px] text-ink-3">القبول متاح بعد وصول تبرير المتدرب. الزيارة قرارك متى رأيت حاجتها.</p>}
    </div>
  );
}

/** Files on a message. Older messages may name a file that was never uploaded here; show the name only. */
function MessageFiles({ m }: { m: Message }) {
  const n = useAttachmentCount(`message:${m.id}`);
  if (n) return <AttachmentChips refId={`message:${m.id}`} />;
  return m.attachment ? <p className="mt-2 inline-flex items-center gap-1.5 rounded-ui border border-line bg-bg px-2 py-1 text-[12.5px] font-semibold"><FileText size={14} className="text-primary" aria-hidden="true" />{m.attachment}</p> : null;
}
