"use client";
// Calendar, circulars and requests: shared by the trainee, office and authority portals.
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Download, Gavel, Plus, Send } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { ACCOUNTS, OFFICES, SUPERVISORS } from "@/lib/data/seed";
import {
  AREA_LABEL, AUDIENCE_LABEL, REQUEST_CATEGORY_LABEL, REQUEST_SLA_DAYS, REQUEST_STATUS_LABEL, circularsFor, dateLabel, daysUntil,
  requestDueBy, toIcs, type CalendarEvent,
} from "@/lib/domain/rules";
import type { Circular, CircularAudience, OfficeHearing, RequestCategory, RequestStatus, Role, SupportRequest } from "@/lib/domain/types";
import { Chip, EmptyState, Explain, PageHeader, Section, SourceTag, type Tone } from "@/components/ui";

const iso = (d: Date) => d.toISOString().slice(0, 10);
const WEEKDAYS = ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];
const monthTitle = (y: number, m: number) => new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { month: "long", year: "numeric" }).format(new Date(Date.UTC(y, m, 1)));
const uid = () => Math.random().toString(36).slice(2, 8);

// ─── Hearings calendar ──────────────────────────────────────────────────────

interface Ev { key: string; date: string; time?: string; title: string; sub: string; kind: "hearing" | "task" | "report"; href?: string; hearing?: OfficeHearing }
const KIND: Record<Ev["kind"], { bar: string; label: string }> = {
  hearing: { bar: "border-s-primary bg-primary-wash", label: "جلسة" },
  task: { bar: "border-s-gold bg-gold-wash", label: "موعد مهمة" },
  report: { bar: "border-s-brick bg-brick-wash", label: "التقرير الشهري" },
};

function MonthGrid({ events, selected, onSelect, cursor, setCursor, today, hearingsOnly = false }: {
  hearingsOnly?: boolean; events: Ev[]; selected: string; onSelect: (d: string) => void; cursor: { y: number; m: number }; setCursor: (c: { y: number; m: number }) => void; today: string;
}) {
  const first = new Date(Date.UTC(cursor.y, cursor.m, 1));
  const days = new Date(Date.UTC(cursor.y, cursor.m + 1, 0)).getUTCDate();
  const cells = [...Array(first.getUTCDay()).fill(null), ...Array.from({ length: days }, (_, i) => iso(new Date(Date.UTC(cursor.y, cursor.m, i + 1))))];
  const byDay = (d: string) => events.filter((e) => e.date === d);
  const shift = (n: number) => { const d = new Date(Date.UTC(cursor.y, cursor.m + n, 1)); setCursor({ y: d.getUTCFullYear(), m: d.getUTCMonth() }); };
  return (
    <div className="card p-3 sm:p-4">
      <div className="mb-3 flex items-center justify-between">
        <button type="button" className="btn btn-icon btn-quiet" onClick={() => shift(-1)} aria-label="الشهر السابق"><ChevronRight size={18} /></button>
        <h2 className="text-[16px] font-bold">{monthTitle(cursor.y, cursor.m)}</h2>
        <button type="button" className="btn btn-icon btn-quiet" onClick={() => shift(1)} aria-label="الشهر التالي"><ChevronLeft size={18} /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11.5px] font-bold text-ink-3">{WEEKDAYS.map((w) => <span key={w} className="py-1">{w}</span>)}</div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (!d) return <span key={`x${i}`} />;
          const evs = byDay(d);
          const isSel = d === selected;
          return (
            <button key={d} type="button" onClick={() => onSelect(d)} aria-pressed={isSel} aria-label={`${dateLabel(d)}${evs.length ? `، ${evs.length} مواعيد` : ""}`}
              className={`flex min-h-14 flex-col items-stretch rounded-ui border p-1 text-start transition-colors sm:min-h-20 ${isSel ? "border-primary bg-primary-wash/60" : "border-line-soft hover:border-line"} ${d < today ? "opacity-60" : ""}`}>
              <span dir="ltr" className={`num self-end text-[12px] font-semibold ${d === today ? "grid size-5 place-items-center rounded-full bg-deep text-white" : "text-ink-2"}`}>{Number(d.slice(8))}</span>
              <span className="mt-auto flex flex-wrap gap-0.5">
                {evs.slice(0, 3).map((e) => <span key={e.key} className={`h-1.5 flex-1 rounded-full ${e.kind === "hearing" ? "bg-primary" : e.kind === "task" ? "bg-gold" : "bg-brick"}`} />)}
              </span>
              <span className="hidden truncate text-[10.5px] text-ink-2 sm:block">{evs[0] ? (evs[0].time ? `${evs[0].time} ` : "") + evs[0].title : ""}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-[12px] text-ink-2">
        <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-4 rounded-full bg-primary" />جلسة في ناجز</span>
        {!hearingsOnly && <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-4 rounded-full bg-gold" />موعد تسليم مهمة</span>}
        {!hearingsOnly && <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-4 rounded-full bg-brick" />آخر موعد للتقرير</span>}
      </div>
    </div>
  );
}

function download(events: Ev[], name: string) {
  const ics = toIcs(events.map((e): CalendarEvent => ({ uid: e.key, title: e.title, date: e.date, time: e.time, place: e.sub })), new Date());
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}

export function TraineeCalendar() {
  const account = useAccount()!;
  const { hearings, tasks } = useStore();
  const now = appNow();
  const today = iso(now);
  const [cursor, setCursor] = useState({ y: now.getUTCFullYear(), m: now.getUTCMonth() });
  const [selected, setSelected] = useState(today);
  const tid = account.refId;

  const events = useMemo<Ev[]>(() => {
    const hs = hearings.filter((h) => h.traineeIds.includes(tid)).map((h): Ev => ({
      key: h.ref, date: h.date, time: h.time, title: h.court, sub: `${h.circuit} · ${AREA_LABEL[h.caseType]}`, kind: "hearing", hearing: h,
    }));
    const ts = tasks.filter((k) => k.traineeId === tid && k.due && (k.status === "assigned" || k.status === "in_progress")).map((k): Ev => ({
      key: k.id, date: k.due.slice(0, 10), time: k.dueTime, title: k.title, sub: "مهمة من الخطة", kind: "task", href: "/trainee/plan",
    }));
    const rp: Ev[] = [0, 1, 2].map((n) => {
      const d = new Date(Date.UTC(cursor.y, cursor.m + n - 1, 10));
      return { key: `rep-${iso(d)}`, date: iso(d), title: "آخر موعد لرفع التقرير الشهري", sub: "مِراس", kind: "report", href: "/trainee/report" };
    });
    return [...hs, ...ts, ...rp].sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")));
  }, [hearings, tasks, tid, cursor]);

  const upcoming = events.filter((e) => e.date >= today).slice(0, 6);
  const day = events.filter((e) => e.date === selected);

  return (
    <div>
      <PageHeader title="جدول الجلسات" purpose="جلساتك المسجّلة في ناجز ومواعيد مهامك وتقريرك في تقويم واحد."
        action={<button type="button" className="btn btn-secondary" onClick={() => download(events.filter((e) => e.date >= today), "miras-calendar.ics")}><Download size={16} aria-hidden="true" /> أضف إلى تقويم جوالك</button>} />
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <MonthGrid events={events} selected={selected} onSelect={setSelected} cursor={cursor} setCursor={setCursor} today={today} />
        <div className="flex flex-col gap-5">
          <Section title={dateLabel(selected)} count={day.length} className="mt-0">
            {day.length === 0 ? <p className="text-[14px] text-ink-3">لا مواعيد في هذا اليوم.</p> : <EventList events={day} />}
          </Section>
          <Section title="القادم" className="mt-0"><EventList events={upcoming} /></Section>
        </div>
      </div>
      <p className="mt-4"><SourceTag source="najiz" /></p>
    </div>
  );
}

function EventList({ events }: { events: Ev[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {events.map((e) => {
        const body = (
          <>
            <div className="flex items-center justify-between gap-2 text-[12px] text-ink-3">
              <span>{KIND[e.kind].label}</span>
              <span dir="ltr" className="num">{e.date.slice(5).replace("-", "/")}{e.time ? ` · ${e.time}` : ""}</span>
            </div>
            <p className="mt-0.5 text-[14px] font-semibold">{e.title}</p>
            <p className="text-[12.5px] text-ink-2">{e.sub}</p>
            {e.hearing && <p className="mt-1 text-[12px] text-ink-3">رقم الجلسة <span dir="ltr" className="num">{e.hearing.ref}</span></p>}
          </>
        );
        return (
          <li key={e.key} className={`rounded-ui border-s-[3px] px-3 py-2 ${KIND[e.kind].bar}`}>
            {e.href ? <Link href={e.href} className="block hover:underline-offset-2">{body}</Link> : body}
          </li>
        );
      })}
    </ul>
  );
}

export function OfficeCalendar() {
  const account = useAccount()!;
  const { hearings, setHearingTrainees, trainees, log } = useStore();
  const now = appNow();
  const today = iso(now);
  const officeId = SUPERVISORS.find((s) => s.id === account.refId)?.officeId;
  const mine = trainees.filter((t) => t.supervisorId === account.refId && (t.stage === "training" || t.stage === "licensing"));
  const list = hearings.filter((h) => h.officeId === officeId && h.date >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const [cursor, setCursor] = useState({ y: now.getUTCFullYear(), m: now.getUTCMonth() });
  const [selected, setSelected] = useState(list[0]?.date ?? today);
  const events: Ev[] = hearings.filter((h) => h.officeId === officeId).map((h) => ({ key: h.ref, date: h.date, time: h.time, title: h.court, sub: h.circuit, kind: "hearing", hearing: h }));
  const unstaffed = list.filter((h) => h.traineeIds.length === 0).length;

  const toggle = (h: OfficeHearing, tid: string) => {
    const next = h.traineeIds.includes(tid) ? h.traineeIds.filter((x) => x !== tid) : [...h.traineeIds, tid];
    setHearingTrainees(h.ref, next);
    void log({ actor: account.name, role: "office", action: next.includes(tid) ? "hearing.register" : "hearing.unregister", refId: h.ref, payload: { traineeId: tid } });
  };
  const shown = list.filter((h) => h.date === selected);

  return (
    <div>
      <PageHeader title="جدول الجلسات" purpose="جلسات المكتب القادمة من ناجز. سجّل المتدرب في الجلسة لتظهر في تقويمه وتُحتسب في خطته."
        meta={unstaffed > 0 ? <Chip tone="warn">{unstaffed} جلسات بلا متدرب</Chip> : undefined} />
      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <MonthGrid events={events} selected={selected} onSelect={setSelected} cursor={cursor} setCursor={setCursor} today={today} hearingsOnly />
        <Section title={selected === "" ? "الجلسات" : dateLabel(selected)} count={shown.length} className="mt-0">
          {shown.length === 0 ? <p className="text-[14px] text-ink-3">لا جلسات للمكتب في هذا اليوم. اختر يومًا عليه علامة.</p> : (
            <ul className="flex flex-col gap-3">
              {shown.map((h) => (
                <li key={h.ref} className="card p-4">
                  <div className="flex items-start gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-ui bg-primary-wash text-primary"><Gavel size={18} aria-hidden="true" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[14.5px] font-semibold">{h.court}</p>
                      <p className="text-[12.5px] text-ink-2">{h.circuit} · {AREA_LABEL[h.caseType]}</p>
                      <p className="mt-0.5 text-[12px] text-ink-3"><span dir="ltr" className="num">{h.time} · {h.ref}</span></p>
                    </div>
                  </div>
                  <p className="mt-3 text-[12.5px] font-semibold text-ink-2">حضور المتدربين</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {mine.map((t) => {
                      const on = h.traineeIds.includes(t.id);
                      return (
                        <button key={t.id} type="button" aria-pressed={on} onClick={() => toggle(h, t.id)}
                          className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-[13px] font-semibold transition-colors ${on ? "border-primary bg-primary text-white" : "border-line text-ink-2 hover:border-primary"}`}>
                          {on ? <Check size={14} aria-hidden="true" /> : <Plus size={14} aria-hidden="true" />} {t.name}
                        </button>
                      );
                    })}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
      <Section title="كل الجلسات القادمة" count={list.length}>
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[560px] text-[13.5px]">
            <thead className="bg-bg text-start text-[12px] text-ink-3"><tr><th className="p-3 text-start font-semibold">الموعد</th><th className="p-3 text-start font-semibold">المحكمة</th><th className="p-3 text-start font-semibold">النوع</th><th className="p-3 text-start font-semibold">المتدربون</th></tr></thead>
            <tbody>
              {list.map((h) => (
                <tr key={h.ref} className="border-t border-line-soft">
                  <td className="p-3"><button type="button" className="font-semibold text-primary hover:underline" onClick={() => { setSelected(h.date); setCursor({ y: +h.date.slice(0, 4), m: +h.date.slice(5, 7) - 1 }); window.scrollTo({ top: 0, behavior: "smooth" }); }}><span dir="ltr" className="num">{h.date.slice(5).replace("-", "/")} · {h.time}</span></button></td>
                  <td className="p-3">{h.court}</td>
                  <td className="p-3">{AREA_LABEL[h.caseType]}</td>
                  <td className="p-3">{h.traineeIds.length ? h.traineeIds.map((id) => trainees.find((t) => t.id === id)?.name.split(" ")[0]).join("، ") : <Chip tone="warn">لم يُسجَّل أحد</Chip>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2"><SourceTag source="najiz" /></p>
      </Section>
    </div>
  );
}

// ─── Circulars ──────────────────────────────────────────────────────────────

export function CircularsInbox() {
  const account = useAccount()!;
  const { circulars, markCircularRead, log } = useStore();
  const now = appNow();
  const list = circularsFor(circulars, account.role);
  const [tab, setTab] = useState<"unread" | "all">(list.some((c) => !c.readBy[account.id]) ? "unread" : "all");
  const shown = tab === "unread" ? list.filter((c) => !c.readBy[account.id]) : list;
  const unread = list.filter((c) => !c.readBy[account.id]).length;
  const ack = (c: Circular) => { markCircularRead(c.id, account.id, now.toISOString()); void log({ actor: account.name, role: account.role, action: "circular.read", refId: c.no, payload: {} }); };

  return (
    <div>
      <PageHeader title="التعاميم" purpose="ما يصدر من الهيئة ويخصّك، وما المطلوب منك فيه." meta={unread ? <Chip tone="brick">{unread} غير مقروءة</Chip> : <Chip tone="ok">اطّلعت على الكل</Chip>} />
      <div className="seg mb-4" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "unread"} onClick={() => setTab("unread")}>غير المقروءة</button>
        <button type="button" role="tab" aria-selected={tab === "all"} onClick={() => setTab("all")}>الكل</button>
      </div>
      {shown.length === 0 ? <EmptyState title="لا تعاميم جديدة" body="اطّلعت على كل ما صدر لك. تجدها في «الكل»." /> : (
        <ol className="flex flex-col gap-4">{shown.map((c) => <CircularCard key={c.id} c={c} read={c.readBy[account.id]} onAck={() => ack(c)} now={now} />)}</ol>
      )}
    </div>
  );
}

function CircularCard({ c, read, onAck, now }: { c: Circular; read?: string; onAck?: () => void; now: Date }) {
  const left = c.action?.by ? daysUntil(c.action.by, now) : undefined;
  return (
    <li className={`card relative overflow-hidden ${read ? "" : "ring-1 ring-brick/30"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-line px-4 py-2.5 text-[12px] text-ink-3">
        <span>تعميم رقم <span dir="ltr" className="num font-semibold text-ink-2">{c.no}</span> · <span dir="ltr" className="num">{dateLabel(c.publishedAt.slice(0, 10))}</span></span>
        <span>إلى: {AUDIENCE_LABEL[c.audience]}</span>
      </div>
      <div className="p-4">
        <h3 className="text-[16px] font-bold">{c.title}</h3>
        <p className="mt-2 max-w-[68ch] text-[14px] leading-7 text-ink-2">{c.body}</p>
        {c.basis && <p className="mt-2 text-[12.5px] text-ink-3">{c.basis}</p>}
        {c.action && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-ui bg-bg px-3 py-2 text-[13.5px]">
            <span className="font-semibold">المطلوب منك:</span> {c.action.text}
            {c.action.by && <Chip tone={left !== undefined && left < 0 ? "neutral" : left !== undefined && left <= 3 ? "warn" : "info"}>{left !== undefined && left < 0 ? "انتهى الموعد" : <>قبل <span dir="ltr" className="num">{c.action.by.slice(5).replace("-", "/")}</span></>}</Chip>}
          </div>
        )}
        {onAck && (
          <div className="mt-4 flex items-center gap-3">
            {read ? <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ok"><Check size={15} aria-hidden="true" /> اطّلعت عليه <span dir="ltr" className="num font-normal text-ink-3">{read.slice(0, 10)}</span></span>
              : <button type="button" className="btn btn-primary btn-sm" onClick={onAck}><Check size={15} aria-hidden="true" /> اطّلعت على التعميم</button>}
          </div>
        )}
      </div>
    </li>
  );
}

export function CircularsAdmin() {
  const account = useAccount()!;
  const { circulars, addCircular, log } = useStore();
  const now = appNow();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ title: "", body: "", audience: "all" as CircularAudience, basis: "", action: "", by: "" });
  const [error, setError] = useState("");
  const list = circularsFor(circulars, "authority");
  const reach = (a: CircularAudience) => ACCOUNTS.filter((x) => a === "all" ? x.role === "trainee" || x.role === "office" : x.role === a);

  const publish = () => {
    if (f.title.trim().length < 6 || f.body.trim().length < 20) return setError("اكتب عنوانًا ونصًّا واضحين (20 حرفًا على الأقل للنص).");
    const no = `ت/1448/${113 + circulars.length - 3}`;
    addCircular({ id: `c-${uid()}`, no, title: f.title.trim(), body: f.body.trim(), audience: f.audience, publishedAt: now.toISOString(),
      basis: f.basis.trim() || undefined, action: f.action.trim() ? { text: f.action.trim(), by: f.by || undefined } : undefined, readBy: {} });
    void log({ actor: account.name, role: "authority", action: "circular.publish", refId: no, payload: { audience: f.audience } });
    setF({ title: "", body: "", audience: "all", basis: "", action: "", by: "" }); setOpen(false); setError("");
  };

  return (
    <div>
      <PageHeader title="التعاميم" purpose="انشر التعميم للفئة المعنية وتابع من اطّلع عليه."
        action={<button type="button" className="btn btn-primary" onClick={() => setOpen(!open)}><Plus size={16} aria-hidden="true" /> تعميم جديد</button>} />
      {open && (
        <div className="card mb-5 grid gap-3 p-4 sm:grid-cols-2">
          <label className="text-[13px] font-semibold sm:col-span-2">العنوان<input className="field mt-1" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
          <label className="text-[13px] font-semibold sm:col-span-2">النص<textarea className="field mt-1 min-h-28" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></label>
          <fieldset className="sm:col-span-2">
            <legend className="text-[13px] font-semibold">يصل إلى</legend>
            <div className="mt-1 flex flex-wrap gap-2">
              {(["trainee", "office", "all"] as const).map((a) => (
                <button key={a} type="button" aria-pressed={f.audience === a} onClick={() => setF({ ...f, audience: a })}
                  className={`min-h-9 rounded-full border px-3 text-[13px] font-semibold ${f.audience === a ? "border-primary bg-primary text-white" : "border-line text-ink-2"}`}>{AUDIENCE_LABEL[a]}</button>
              ))}
            </div>
          </fieldset>
          <label className="text-[13px] font-semibold">السند النظامي (اختياري)<input className="field mt-1" placeholder="وفق المادة ... من اللائحة التنفيذية لنظام المحاماة" value={f.basis} onChange={(e) => setF({ ...f, basis: e.target.value })} /></label>
          <label className="text-[13px] font-semibold">المطلوب من المستلم (اختياري)<input className="field mt-1" value={f.action} onChange={(e) => setF({ ...f, action: e.target.value })} /></label>
          <label className="text-[13px] font-semibold">قبل تاريخ<input type="date" dir="ltr" className="field mt-1" value={f.by} onChange={(e) => setF({ ...f, by: e.target.value })} /></label>
          {error && <p role="alert" className="text-[13px] font-semibold text-risk sm:col-span-2">{error}</p>}
          <div className="flex gap-2 sm:col-span-2"><button type="button" className="btn btn-primary" onClick={publish}><Send size={15} aria-hidden="true" /> نشر</button><button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>إلغاء</button></div>
        </div>
      )}
      <ol className="flex flex-col gap-3">
        {list.map((c) => {
          const people = reach(c.audience);
          const read = people.filter((p) => c.readBy[p.id]).length;
          const pct = people.length ? Math.round((read / people.length) * 100) : 0;
          return (
            <li key={c.id} className="card flex flex-wrap items-center gap-4 p-4">
              <div className="min-w-0 flex-1">
                <p className="text-[12px] text-ink-3"><span dir="ltr" className="num">{c.no}</span> · {AUDIENCE_LABEL[c.audience]}</p>
                <p className="mt-0.5 text-[15px] font-semibold">{c.title}</p>
              </div>
              <div className="w-48">
                <div className="flex justify-between text-[12px] text-ink-2"><span>اطّلع</span><span dir="ltr" className="num font-semibold">{read}/{people.length}</span></div>
                <div className="mt-1 flex h-2 gap-0.5">{people.map((p) => <span key={p.id} title={p.name} className={`flex-1 rounded-[2px] ${c.readBy[p.id] ? "bg-primary" : "bg-line"}`} />)}</div>
                <p className="mt-1 text-[11.5px] text-ink-3">{pct}% من الحسابات المستهدفة</p>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-[13px] text-ink-3">المصدر: سجل الاطّلاع في مِراس</p>
    </div>
  );
}

// ─── Requests ───────────────────────────────────────────────────────────────

const STATUS_TONE: Record<RequestStatus, Tone> = { open: "info", in_review: "primary", needs_info: "warn", closed: "neutral" };
const STAGES: RequestStatus[] = ["open", "in_review", "closed"];

function DueChip({ r, now }: { r: SupportRequest; now: Date }) {
  if (r.status === "closed") return null;
  const d = daysUntil(r.dueBy, now);
  return <Chip tone={d < 0 ? "risk" : d <= 1 ? "warn" : "neutral"}>{d < 0 ? <>تجاوز موعد الرد بـ <span dir="ltr" className="num">{-d}</span> يوم</> : d === 0 ? "الرد اليوم" : <>الرد خلال <span dir="ltr" className="num">{d}</span> يوم</>}</Chip>;
}

function Thread({ r, role, onReply }: { r: SupportRequest; role: Role; onReply: (text: string, status?: RequestStatus) => void }) {
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const at = STAGES.indexOf(r.status === "needs_info" ? "in_review" : r.status);
  const send = (status?: RequestStatus) => {
    if (text.trim().length < 3 && status !== "in_review") return setErr("اكتب ردًا قبل الإرسال.");
    onReply(text.trim() || "بدأت معالجة الطلب.", status); setText(""); setErr("");
  };
  return (
    <div className="card p-4">
      <ol className="mb-4 flex items-center gap-2" aria-label="مراحل الطلب">
        {STAGES.map((s, i) => (
          <li key={s} className="flex flex-1 items-center gap-2">
            <span className={`grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-bold ${i <= at ? "bg-primary text-white" : "bg-line-soft text-ink-3"}`}>{i < at || r.status === "closed" ? <Check size={13} /> : <span className="num">{i + 1}</span>}</span>
            <span className={`text-[12.5px] font-semibold ${i <= at ? "text-ink" : "text-ink-3"}`}>{REQUEST_STATUS_LABEL[s]}</span>
            {i < STAGES.length - 1 && <span className={`h-px flex-1 ${i < at ? "bg-primary" : "bg-line"}`} />}
          </li>
        ))}
      </ol>
      <ol className="flex flex-col gap-3">
        {r.events.map((e, i) => (
          <li key={i} className={`max-w-[85%] rounded-card px-3 py-2 text-[14px] ${e.role === "authority" ? "self-end bg-deep text-white" : "self-start bg-bg"}`}>
            <p className={`text-[11.5px] ${e.role === "authority" ? "text-white/70" : "text-ink-3"}`}>{e.by} · <span dir="ltr" className="num">{e.at.slice(0, 16).replace("T", " ")}</span></p>
            <p className="mt-0.5 leading-7">{e.text}</p>
          </li>
        ))}
      </ol>
      {r.status !== "closed" && (role === "authority" || r.status === "needs_info" || r.status === "open" || r.status === "in_review") && (
        <div className="mt-4 border-t border-line pt-3">
          <label className="text-[13px] font-semibold">{role === "authority" ? "ردّ الهيئة" : "أضف توضيحًا"}<textarea className="field mt-1 min-h-20" value={text} onChange={(e) => setText(e.target.value)} /></label>
          {err && <p role="alert" className="mt-1 text-[13px] font-semibold text-risk">{err}</p>}
          <div className="mt-2 flex flex-wrap gap-2">
            {role === "authority" ? <>
              {r.status === "open" && <button type="button" className="btn btn-secondary btn-sm" onClick={() => send("in_review")}>بدء المعالجة</button>}
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => send("needs_info")}>طلب معلومات</button>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => send("closed")}><Check size={14} aria-hidden="true" /> الرد وإغلاق الطلب</button>
            </> : <button type="button" className="btn btn-primary btn-sm" onClick={() => send(r.status === "needs_info" ? "in_review" : undefined)}><Send size={14} aria-hidden="true" /> إرسال</button>}
          </div>
        </div>
      )}
    </div>
  );
}

export function MyRequests({ embedded = false }: { embedded?: boolean } = {}) {
  const account = useAccount()!;
  const { requests, addRequest, addRequestEvent, log } = useStore();
  const now = appNow();
  const mine = requests.filter((r) => r.accountId === account.id);
  const [openId, setOpenId] = useState<string | null>(mine[0]?.id ?? null);
  const [compose, setCompose] = useState(mine.length === 0);
  const [f, setF] = useState({ category: "" as RequestCategory | "", subject: "", text: "" });
  const [err, setErr] = useState("");
  const cats: RequestCategory[] = ["plan", "report", "placement", "licence", "account", "other"];

  const submit = () => {
    if (!f.category) return setErr("اختر نوع الطلب.");
    if (f.subject.trim().length < 6 || f.text.trim().length < 15) return setErr("اكتب عنوانًا وتفاصيل كافية ليُفهم الطلب من أول قراءة.");
    const at = now.toISOString();
    const no = `REQ-26-0${419 + requests.length}`;
    const r: SupportRequest = { id: `rq-${uid()}`, no, accountId: account.id, fromName: account.name, fromRole: account.role, category: f.category, subject: f.subject.trim(),
      createdAt: at, dueBy: requestDueBy(at), status: "open", events: [{ at, by: account.name, role: account.role, text: f.text.trim(), status: "open" }] };
    addRequest(r); void log({ actor: account.name, role: account.role, action: "request.open", refId: no, payload: { category: f.category } });
    setOpenId(r.id); setCompose(false); setF({ category: "", subject: "", text: "" }); setErr("");
  };
  const current = mine.find((r) => r.id === openId);

  return (
    <div>
      {embedded ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13.5px] text-ink-2">{account.role === "office" ? "اسأل الهيئة عن متدربيك أو المقاعد أو الاتفاقيات، وتابع الرد هنا." : "اسأل الهيئة عن خطتك أو تقريرك أو رخصتك، وتابع الرد هنا."}</p>
          {!compose && <button type="button" className="btn btn-primary" onClick={() => setCompose(true)}><Plus size={16} aria-hidden="true" /> طلب جديد</button>}
        </div>
      ) : (
        <PageHeader title={account.role === "office" ? "طلبات المكتب" : "طلباتي للهيئة"} purpose="استفسار أو طلب يخصّ تدريبك، بموعد رد معلوم ومسار تتابعه."
          action={<button type="button" className="btn btn-primary" onClick={() => setCompose(true)}><Plus size={16} aria-hidden="true" /> طلب جديد</button>} />
      )}
      {compose && (
        <div className="card mb-5 p-4">
          <p className="text-[13px] font-semibold">نوع الطلب</p>
          <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {cats.map((c) => (
              <button key={c} type="button" aria-pressed={f.category === c} onClick={() => setF({ ...f, category: c })}
                className={`min-h-11 rounded-ui border px-3 text-start text-[13.5px] font-semibold ${f.category === c ? "border-primary bg-primary-wash text-primary" : "border-line hover:border-ink-3"}`}>{REQUEST_CATEGORY_LABEL[c]}</button>
            ))}
          </div>
          <label className="mt-3 block text-[13px] font-semibold">العنوان<input className="field mt-1" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} /></label>
          <label className="mt-3 block text-[13px] font-semibold">التفاصيل<textarea className="field mt-1 min-h-24" value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} /></label>
          <p className="mt-2 text-[12.5px] text-ink-3">ترد الهيئة خلال <span dir="ltr" className="num">{REQUEST_SLA_DAYS}</span> أيام. <Explain term="ليس بلاغًا">هذه القناة للطلبات والاستفسارات الإجرائية. لا تُستخدم للشكوى من شخص أو مكتب.</Explain></p>
          {err && <p role="alert" className="mt-2 text-[13px] font-semibold text-risk">{err}</p>}
          <div className="mt-3 flex gap-2"><button type="button" className="btn btn-primary" onClick={submit}><Send size={15} aria-hidden="true" /> إرسال الطلب</button>{mine.length > 0 && <button type="button" className="btn btn-secondary" onClick={() => setCompose(false)}>إلغاء</button>}</div>
        </div>
      )}
      {mine.length > 0 && (
        <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
          <ul className="flex flex-col gap-2">
            {mine.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => setOpenId(r.id)} aria-pressed={r.id === openId}
                  className={`card w-full p-3 text-start ${r.id === openId ? "border-primary" : ""}`}>
                  <div className="flex items-center justify-between gap-2"><span dir="ltr" className="num text-[12px] text-ink-3">{r.no}</span><Chip tone={STATUS_TONE[r.status]}>{REQUEST_STATUS_LABEL[r.status]}</Chip></div>
                  <p className="mt-1 text-[14px] font-semibold">{r.subject}</p>
                  <div className="mt-1.5 flex items-center gap-2 text-[12px] text-ink-3">{REQUEST_CATEGORY_LABEL[r.category]} <DueChip r={r} now={now} /></div>
                </button>
              </li>
            ))}
          </ul>
          {current && <Thread r={current} role={account.role} onReply={(text, status) => {
            addRequestEvent(current.id, { at: now.toISOString(), by: account.name, role: account.role, text, status });
          }} />}
        </div>
      )}
    </div>
  );
}

export function RequestsInbox({ embedded = false }: { embedded?: boolean } = {}) {
  const account = useAccount()!;
  const { requests, addRequestEvent, log } = useStore();
  const now = appNow();
  const [filter, setFilter] = useState<"active" | "closed">("active");
  const list = requests.filter((r) => (filter === "active" ? r.status !== "closed" : r.status === "closed"))
    .sort((a, b) => a.dueBy.localeCompare(b.dueBy));
  const [openId, setOpenId] = useState<string | null>(list[0]?.id ?? null);
  const current = requests.find((r) => r.id === openId);
  const late = requests.filter((r) => r.status !== "closed" && daysUntil(r.dueBy, now) < 0).length;
  const role = (r: SupportRequest) => r.fromRole === "office" ? (OFFICES.find((o) => o.id === SUPERVISORS.find((s) => s.id === ACCOUNTS.find((a) => a.id === r.accountId)?.refId)?.officeId)?.name ?? "مكتب") : "متدرب";

  return (
    <div>
      {embedded ? (
        <div className="mb-3 flex flex-wrap gap-2">{late > 0 && <Chip tone="risk">{late} تجاوزت موعد الرد</Chip>}<Chip>{requests.filter((r) => r.status !== "closed").length} مفتوحة</Chip></div>
      ) : (
        <PageHeader title="الطلبات الواردة" purpose="طلبات المتدربين والمكاتب، مرتبة بموعد الرد."
          meta={<>{late > 0 && <Chip tone="risk">{late} تجاوزت موعد الرد</Chip>}<Chip>{requests.filter((r) => r.status !== "closed").length} مفتوحة</Chip></>} />
      )}
      <div className="seg mb-4" role="tablist">
        <button type="button" role="tab" aria-selected={filter === "active"} onClick={() => setFilter("active")}>المفتوحة</button>
        <button type="button" role="tab" aria-selected={filter === "closed"} onClick={() => setFilter("closed")}>المغلقة</button>
      </div>
      {list.length === 0 ? <EmptyState title="لا طلبات هنا" body={filter === "active" ? "كل الطلبات أُغلقت." : "لم يُغلق طلب بعد."} /> : (
        <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
          <ul className="flex flex-col gap-2">
            {list.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => setOpenId(r.id)} aria-pressed={r.id === openId} className={`card w-full p-3 text-start ${r.id === openId ? "border-primary" : ""}`}>
                  <div className="flex items-center justify-between gap-2 text-[12px] text-ink-3"><span>{r.fromName} · {role(r)}</span><Chip tone={STATUS_TONE[r.status]}>{REQUEST_STATUS_LABEL[r.status]}</Chip></div>
                  <p className="mt-1 text-[14px] font-semibold">{r.subject}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-ink-3">{REQUEST_CATEGORY_LABEL[r.category]} <DueChip r={r} now={now} /></div>
                </button>
              </li>
            ))}
          </ul>
          {current && <Thread r={current} role="authority" onReply={(text, status) => {
            addRequestEvent(current.id, { at: now.toISOString(), by: account.name, role: "authority", text, status });
            void log({ actor: account.name, role: "authority", action: `request.${status ?? "reply"}`, refId: current.no, payload: {} });
          }} />}
        </div>
      )}
      <p className="mt-4 text-[13px] text-ink-3">المصدر: سجل الطلبات في مِراس · موعد الرد <span dir="ltr" className="num">{REQUEST_SLA_DAYS}</span> أيام من فتح الطلب</p>
    </div>
  );
}

/** Small home-page strip: the newest unread circular, with a link to all. */
export function CircularStrip() {
  const account = useAccount()!;
  const circulars = useStore((s) => s.circulars);
  const base = account.role === "office" ? "/office" : "/trainee";
  const c = circularsFor(circulars, account.role).find((x) => !x.readBy[account.id]);
  if (!c) return null;
  return (
    <Link href={`${base}/circulars`} className="card-link card mb-5 flex items-center gap-3 border-s-[3px] border-s-brick p-3">
      <span className="text-[12px] font-bold text-brick">تعميم جديد</span>
      <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{c.title}</span>
      <ArrowLeft size={16} className="text-ink-3" aria-hidden="true" />
    </Link>
  );
}

