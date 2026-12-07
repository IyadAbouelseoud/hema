"use client";
import { useState } from "react";
import { AlertTriangle, ArrowDown, ArrowUp, Check, Lock, Pencil, Plus, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { OFFICES, SUPERVISORS } from "@/lib/data/seed";
import { AREA_LABEL, MIN_HOURS_WEEK, dateLabel, isoDay } from "@/lib/domain/rules";
import type { PracticeArea, Seat } from "@/lib/domain/types";
import { Avatar, Chip, EmptyState, Explain, PageHeader, Section } from "@/components/ui";

const uid = () => Math.random().toString(36).slice(2, 7);
const money = (n: number) => `${n.toLocaleString("en")} ر.س`;

/** Plain-language list of what changed in published terms, shown to applicants. */
function diff(a: Seat, b: Seat) {
  const out: string[] = [];
  if (a.stipend !== b.stipend) out.push(`المكافأة ${money(a.stipend)} ← ${money(b.stipend)}`);
  if (a.hoursPerWeek !== b.hoursPerWeek) out.push(`الساعات ${a.hoursPerWeek} ← ${b.hoursPerWeek}`);
  if (a.openings !== b.openings) out.push(`المقاعد ${a.openings} ← ${b.openings}`);
  if (a.practiceAreas.join() !== b.practiceAreas.join()) out.push("المجالات");
  if (a.requirements.join() !== b.requirements.join()) out.push("المتطلبات");
  if ((a.description ?? "") !== (b.description ?? "") || (a.title ?? "") !== (b.title ?? "")) out.push("الوصف");
  if (a.closesAt !== b.closesAt) out.push(`الإغلاق ${dateLabel(b.closesAt)}`);
  return out.join("، ");
}

export default function SeatsPage() {
  const account = useAccount()!;
  const { trainees, seats, matchRounds, setSeatRanks, upsertSeat, log } = useStore();
  const supervisor = SUPERVISORS.find((s) => s.id === account.refId)!;
  const office = OFFICES.find((o) => o.id === supervisor.officeId)!;
  const mySeats = seats.filter((s) => s.officeId === office.id);
  const round = matchRounds[0];
  const locked = round?.status === "matched";
  const now = appNow();
  const current = trainees.filter((t) => t.supervisorId === supervisor.id && (t.stage === "training" || t.stage === "licensing")).length;
  const [tab, setTab] = useState<"seats" | "rank">("seats");
  const [editing, setEditing] = useState<Seat | null>(null);
  const [flash, setFlash] = useState("");
  const applicants = (id: string) => round ? Object.values(round.traineeRanks).filter((l) => l.includes(id)).length : 0;

  const fresh = (): Seat => ({ id: `seat-${uid()}`, officeId: office.id, supervisorId: supervisor.id, city: office.city, practiceAreas: [], hoursPerWeek: 40, stipend: 4000,
    planId: "p1", openings: 1, publishedAt: isoDay(now), closesAt: round?.closesAt ?? isoDay(now), requirements: ["بكالوريوس قانون أو شريعة"], title: "", description: "", preferredSkills: [], state: "draft" });

  const save = (seat: Seat, publish: boolean) => {
    const before = seats.find((x) => x.id === seat.id);
    const change = before && before.state !== "draft" ? diff(before, seat) : "";
    const next: Seat = { ...seat, state: publish ? "published" : seat.state ?? "draft", updatedAt: now.toISOString(),
      publishedAt: publish && before?.state !== "published" ? isoDay(now) : seat.publishedAt,
      revisions: change ? [...(seat.revisions ?? []), { at: now.toISOString(), change }] : seat.revisions };
    upsertSeat(next);
    void log({ actor: account.name, role: "office", action: publish ? (before?.state === "published" ? "تعديل شروط مقعد منشور" : "نشر مقعد تدريب") : "حفظ مسودة مقعد", refId: seat.id, payload: next });
    setFlash(publish ? (change ? `حُفظ التعديل، ويراه المتقدمون: ${change}.` : "نُشر المقعد بشروطه، ويظهر للخريجين الآن.") : "حُفظت المسودة. لا تظهر للخريجين قبل النشر.");
    setEditing(null);
  };

  return (
    <div>
      <PageHeader title="المقاعد والمطابقة" purpose="الشروط تُعلن قبل المقابلة، ولا تتغير بعد المطابقة"
        action={!editing && !locked ? <button type="button" className="btn btn-primary" onClick={() => { setEditing(fresh()); setTab("seats"); setFlash(""); }}><Plus size={16} aria-hidden="true" /> مقعد جديد</button> : undefined} />

      {flash && <p role="status" className="mb-4 flex items-center gap-2 rounded-ui bg-ok-wash p-3 font-semibold text-ok"><Check size={18} aria-hidden="true" /> {flash}</p>}
      {editing && <Editor seat={editing} applicants={applicants(editing.id)} free={supervisor.traineeCap - current} onCancel={() => setEditing(null)} onSave={save} />}

      <div className="mb-5 grid gap-3 lg:grid-cols-[minmax(0,1fr)_300px]">
        {round && <RoundStrip round={round} today={isoDay(now)} />}
        <div className="card p-4">
          <p className="flex items-baseline justify-between text-[13px]"><span className="font-bold">طاقة المشرف</span><span className="text-ink-3">المادة 30</span></p>
          <div className="mt-2 flex gap-1" aria-hidden="true">
            {Array.from({ length: supervisor.traineeCap }, (_, i) => {
              const open = mySeats.filter((x) => x.state !== "draft").reduce((a, x) => a + x.openings, 0);
              const cls = i < current ? "bg-deep" : i < current + open ? "bg-brick" : "border border-dashed border-line bg-surface";
              return <span key={i} className={`h-6 flex-1 rounded-[4px] ${cls}`} />;
            })}
          </div>
          <p className="mt-2 flex flex-wrap gap-x-3 text-[12px] text-ink-2">
            <span className="flex items-center gap-1"><span className="size-2.5 rounded-[2px] bg-deep" aria-hidden="true" />متدربون <span className="num">{current}</span></span>
            <span className="flex items-center gap-1"><span className="size-2.5 rounded-[2px] bg-brick" aria-hidden="true" />مقاعد منشورة <span className="num">{mySeats.filter((x) => x.state !== "draft").reduce((a, x) => a + x.openings, 0)}</span></span>
            <span>الحد <span className="num">{supervisor.traineeCap}</span></span>
          </p>
        </div>
      </div>

      <div className="tabs mb-4" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "seats"} onClick={() => setTab("seats")}>مقاعدك <span className="num text-ink-3">{mySeats.length}</span></button>
        <button type="button" role="tab" aria-selected={tab === "rank"} onClick={() => setTab("rank")}>ترتيب المتقدمين</button>
      </div>

      {tab === "seats" && (mySeats.length === 0 ? <EmptyState title="لا مقاعد بعد" body="أضف مقعدًا بشروطه قبل إغلاق دورة المطابقة ليظهر للخريجين." /> : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {mySeats.map((s) => (
            <li key={s.id} className={`card card-edge p-4 ${s.state === "draft" ? "border-dashed" : ""}`} style={{ "--edge": s.state === "draft" ? "var(--color-ink-3)" : "var(--color-primary)" } as React.CSSProperties}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold">{s.title || `مقعد ${s.practiceAreas.map((a) => AREA_LABEL[a]).join(" و")}`}</p>
                  <p className="text-[13px] text-ink-3">{s.practiceAreas.map((a) => AREA_LABEL[a]).join(" · ")} · {s.city}</p>
                </div>
                <Chip tone={s.state === "draft" ? "neutral" : "ok"}>{s.state === "draft" ? "مسودة" : "منشور"}</Chip>
              </div>
              <dl className="mt-3 grid grid-cols-4 gap-2 text-[13px]">
                <div><dt className="text-ink-3">المكافأة</dt><dd className="num font-bold">{money(s.stipend)}</dd></div>
                <div><dt className="text-ink-3">الساعات</dt><dd className="num font-bold">{s.hoursPerWeek}</dd></div>
                <div><dt className="text-ink-3">المقاعد</dt><dd className="num font-bold">{s.openings}</dd></div>
                <div><dt className="text-ink-3">المتقدمون</dt><dd className="num font-bold">{applicants(s.id)}</dd></div>
              </dl>
              {s.requirements.length > 0 && <ul className="mt-3 flex flex-wrap gap-1.5">{s.requirements.map((r) => <li key={r}><Chip dot={false}>{r}</Chip></li>)}</ul>}
              {round && applicants(s.id) > 0 && (
                <button type="button" onClick={() => setTab("rank")} className="mt-3 flex w-full items-center gap-2 rounded-ui bg-bg px-3 py-2 text-start text-[13px] hover:bg-line-soft">
                  <span className="flex -space-x-2 rtl:space-x-reverse">
                    {Object.entries(round.traineeRanks).filter(([, l]) => l.includes(s.id)).slice(0, 4).map(([id]) => { const t = trainees.find((x) => x.id === id); return t ? <span key={id} className="rounded-full ring-2 ring-bg"><Avatar name={t.name} size={24} /></span> : null; })}
                  </span>
                  <span className="flex-1"><span className="num font-semibold">{applicants(s.id)}</span> متقدمين أضافوا المقعد إلى ترتيبهم</span>
                  <span className="font-semibold text-primary">رتّبهم</span>
                </button>
              )}
              {!!s.revisions?.length && <p className="mt-2 text-[12px] text-warn">آخر تعديل منشور: {s.revisions.at(-1)!.change}</p>}
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-line-soft pt-3">
                <span className="text-[12px] text-ink-3">{s.state === "draft" ? "غير ظاهر للخريجين" : <>منشور منذ <span className="num">{dateLabel(s.publishedAt)}</span> · يُغلق <span className="num">{dateLabel(s.closesAt)}</span></>}</span>
                {locked ? <Chip><Lock size={12} aria-hidden="true" /> مقفل بعد المطابقة</Chip>
                  : <button type="button" className="btn btn-soft btn-sm" onClick={() => { setEditing(s); setFlash(""); window.scrollTo({ top: 0, behavior: "smooth" }); }}><Pencil size={14} aria-hidden="true" /> تعديل</button>}
              </div>
            </li>
          ))}
          {!locked && !editing && (
            <li>
              <button type="button" onClick={() => { setEditing(fresh()); setFlash(""); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                className="grid h-full min-h-40 w-full place-items-center rounded-card border-2 border-dashed border-line p-4 text-center text-ink-2 hover:border-primary hover:text-primary">
                <span><Plus size={22} className="mx-auto" aria-hidden="true" /><span className="mt-1 block font-semibold">أضف مقعدًا آخر</span><span className="text-[12.5px] text-ink-3">يُنشر بشروطه قبل إغلاق الدورة</span></span>
              </button>
            </li>
          )}
        </ul>
      ))}

      {tab === "rank" && (
      <Section title="مقاعدك في دورة المطابقة" hint={round ? `${round.title} · يُغلق الترتيب ${dateLabel(round.closesAt)}` : undefined}
        action={<Explain term="ترتيب المتقدمين">رتّب من تقدّم لمقعدك بحسب تفضيلك. لا ترى ترتيبهم لمقعدك، ولا يرون ترتيبك لهم. تجري الهيئة المطابقة بعد الإغلاق.</Explain>}>
        {mySeats.length === 0 ? <EmptyState title="لا مقاعد منشورة" body="انشر مقعدًا بشروطه قبل الدورة القادمة لتظهر للخريجين." /> : (
          <ul className="grid gap-3">
            {mySeats.filter((x) => x.state !== "draft").map((s) => {
              const applicants = round ? Object.entries(round.traineeRanks).filter(([, list]) => list.includes(s.id)).map(([id]) => id) : [];
              const ranked = (round?.seatRanks[s.id] ?? []).filter((id) => applicants.includes(id));
              const unranked = applicants.filter((id) => !ranked.includes(id));
              const order = [...ranked, ...unranked];
              const save = (next: string[]) => { setSeatRanks(round.id, s.id, next); };
              const move = (i: number, d: -1 | 1) => { const n = [...order]; [n[i], n[i + d]] = [n[i + d], n[i]]; save(n); };
              const locked = round?.status === "matched";
              return (
                <li key={s.id} className="card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-bold">مقعد {s.practiceAreas.map((a) => AREA_LABEL[a]).join(" و")} · {s.city}</p>
                      <p className="text-[14px] text-ink-2"><span className="num">{s.stipend.toLocaleString("en")}</span> ر.س شهريًا · <span className="num">{s.hoursPerWeek}</span> ساعة أسبوعيًا · <span className="num">{s.openings}</span> مقعد</p>
                    </div>
                    <Chip tone="neutral"><Lock size={13} aria-hidden="true" /> الشروط منشورة منذ {dateLabel(s.publishedAt)}</Chip>
                  </div>
                  <p className="mt-4 font-semibold">المتقدمون (<span className="num">{order.length}</span>)</p>
                  {order.length === 0 ? <p className="text-ink-2">لم يضف أحد هذا المقعد إلى ترتيبه بعد.</p> : (
                    <ol className="mt-2 flex flex-col gap-2">
                      {order.map((id, i) => {
                        const t = trainees.find((x) => x.id === id)!;
                        return (
                          <li key={id} className="flex items-center gap-3 rounded-ui border border-line p-2 ps-3">
                            <span className="num grid size-8 shrink-0 place-items-center rounded-full bg-deep text-white font-bold">{i + 1}</span>
                            <Avatar name={t.name} size={32} />
                            <span className="min-w-0 flex-1"><span className="block font-semibold">{t.name}</span><span className="text-[13px] text-ink-2">{t.city} · التدريب النظري <span className="num">{t.theoretical.progressPct}%</span>{t.gpa && <> · <span className="num" dir="ltr">{t.gpa}</span></>}</span></span>
                            {!locked && <>
                              <button type="button" className="btn btn-quiet px-2" disabled={i === 0} aria-label={`ارفع ${t.name}`} onClick={() => move(i, -1)}><ArrowUp size={18} aria-hidden="true" /></button>
                              <button type="button" className="btn btn-quiet px-2" disabled={i === order.length - 1} aria-label={`أنزل ${t.name}`} onClick={() => move(i, 1)}><ArrowDown size={18} aria-hidden="true" /></button>
                            </>}
                          </li>
                        );
                      })}
                    </ol>
                  )}
                  {unranked.length > 0 && !locked && <button type="button" className="btn btn-quiet mt-2" onClick={() => save(order)}>اعتمد هذا الترتيب</button>}
                  {locked && <p className="mt-2 text-[14px] text-ink-2">أُعلنت نتائج المطابقة. الشروط المعلنة هي شروط العقد.</p>}
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      )}
    </div>
  );
}

function RoundStrip({ round, today }: { round: { title: string; opensAt: string; closesAt: string; status: string }; today: string }) {
  const steps = [
    { label: "نشر الشروط", at: round.opensAt },
    { label: "الترتيب من الطرفين", at: round.opensAt },
    { label: "إغلاق الترتيب", at: round.closesAt },
    { label: "إعلان النتائج", at: "" },
  ];
  const cur = round.status === "matched" ? 3 : today > round.closesAt ? 2 : 1;
  const days = Math.max(0, Math.round((Date.parse(round.closesAt) - Date.parse(today)) / 864e5));
  return (
    <div className="card p-4">
      <p className="flex flex-wrap items-baseline justify-between gap-2 text-[13px]">
        <span className="font-bold">{round.title}</span>
        {cur < 2 && <span className="text-ink-2">يُغلق الترتيب بعد <span className="num font-bold text-ink">{days}</span> يومًا</span>}
      </p>
      <ol className="mt-3 grid grid-cols-4 gap-2">
        {steps.map((st, i) => (
          <li key={st.label} aria-current={i === cur ? "step" : undefined}>
            <span className={`block h-1.5 rounded-[2px] ${i < cur ? "bg-primary" : i === cur ? "bg-brick" : "bg-line"}`} />
            <span className={`mt-1.5 block text-[12.5px] ${i === cur ? "font-bold" : "text-ink-3"}`}>{st.label}</span>
            {st.at && <span className="num block text-[11.5px] text-ink-3">{dateLabel(st.at)}</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}

const AREAS = (Object.keys(AREA_LABEL) as PracticeArea[]).filter((a) => a !== "general");

function Editor({ seat, applicants, free, onCancel, onSave }: { seat: Seat; applicants: number; free: number; onCancel: () => void; onSave: (s: Seat, publish: boolean) => void }) {
  const office = OFFICES.find((o) => o.id === seat.officeId)!;
  const [f, setF] = useState<Seat>(seat);
  const [req, setReq] = useState("");
  const [skill, setSkill] = useState("");
  const published = seat.state === "published";
  const lowHours = f.hoursPerWeek < MIN_HOURS_WEEK;
  const overCap = f.openings > Math.max(free, 0) + (published ? seat.openings : 0) && f.openings > seat.openings;
  const valid = f.practiceAreas.length > 0 && f.hoursPerWeek > 0 && f.openings > 0 && f.stipend >= 0 && !lowHours && !overCap;
  const num = (k: "stipend" | "hoursPerWeek" | "openings") => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: Math.max(0, Number(e.target.value) || 0) });
  const change = published ? diff(seat, f) : "";

  return (
    <section className="card mb-6 overflow-hidden ring-2 ring-primary/25" aria-label="محرر المقعد">
      <div className="flex items-center justify-between border-b border-line bg-bg px-4 py-2.5">
        <p className="font-bold">{seat.state === "draft" && !seat.title ? "مقعد جديد" : "تعديل المقعد"}</p>
        <button type="button" className="btn btn-quiet btn-icon" aria-label="إغلاق" onClick={onCancel}><X size={16} aria-hidden="true" /></button>
      </div>
      <div className="grid gap-5 p-4 lg:grid-cols-[1fr_300px]">
        <div className="grid gap-3 md:grid-cols-3">
          <label className="text-[13.5px] md:col-span-3"><span className="font-semibold">عنوان المقعد</span>
            <input className="field mt-1" value={f.title ?? ""} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="مثال: متدرب في التقاضي التجاري" /></label>
          <fieldset className="md:col-span-3"><legend className="text-[13.5px] font-semibold">المجالات</legend>
            <div className="mt-1 flex flex-wrap gap-1.5">{AREAS.filter((a) => office.practiceAreas.includes(a)).map((a) => (
              <button key={a} type="button" className="pick" aria-pressed={f.practiceAreas.includes(a)} onClick={() => setF({ ...f, practiceAreas: f.practiceAreas.includes(a) ? f.practiceAreas.filter((x) => x !== a) : [...f.practiceAreas, a] })}>{f.practiceAreas.includes(a) && <Check size={14} aria-hidden="true" />}{AREA_LABEL[a]}</button>
            ))}</div></fieldset>
          <label className="text-[13.5px]"><span className="font-semibold">المكافأة الشهرية (ر.س)</span><input type="number" min={0} step={250} dir="ltr" className="field num mt-1" value={f.stipend} onChange={num("stipend")} /></label>
          <label className="text-[13.5px]"><span className="font-semibold">الساعات أسبوعيًا</span><input type="number" min={1} max={48} dir="ltr" className={`field num mt-1 ${lowHours ? "border-risk" : ""}`} value={f.hoursPerWeek} onChange={num("hoursPerWeek")} /></label>
          <label className="text-[13.5px]"><span className="font-semibold">عدد المقاعد</span><input type="number" min={1} max={5} dir="ltr" className={`field num mt-1 ${overCap ? "border-risk" : ""}`} value={f.openings} onChange={num("openings")} /></label>
          {lowHours && <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-risk md:col-span-3"><AlertTriangle size={14} aria-hidden="true" /> الحد الأدنى {MIN_HOURS_WEEK} ساعة أسبوعيًا وفق القرار الوزاري (المادة 32).</p>}
          {overCap && <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-risk md:col-span-3"><AlertTriangle size={14} aria-hidden="true" /> يتجاوز حد المتدربين للمشرف (المادة 30). المتاح: <span className="num">{Math.max(free, 0)}</span>.</p>}
          <label className="text-[13.5px] md:col-span-3"><span className="font-semibold">وصف قصير</span>
            <textarea className="field mt-1 min-h-16 py-2" value={f.description ?? ""} onChange={(e) => setF({ ...f, description: e.target.value })} placeholder="ماذا سيفعل المتدرب في أسبوعه الأول؟" /></label>
          <ListField label="المتطلبات" items={f.requirements} value={req} setValue={setReq} onChange={(l) => setF({ ...f, requirements: l })} placeholder="مثال: التفرغ الكامل" />
          <ListField label="مهارات مفضّلة" items={f.preferredSkills ?? []} value={skill} setValue={setSkill} onChange={(l) => setF({ ...f, preferredSkills: l })} placeholder="مثال: صياغة المذكرات" />
          <label className="text-[13.5px]"><span className="font-semibold">يُغلق التقديم</span><input type="date" dir="ltr" className="field num mt-1" value={f.closesAt} onChange={(e) => setF({ ...f, closesAt: e.target.value })} /></label>
        </div>
        <aside className="card-sand flex flex-col p-4">
          <p className="text-[12.5px] font-semibold text-gold">كما يراه الخريج</p>
          <p className="mt-2 font-bold">{f.title || "عنوان المقعد"}</p>
          <p className="text-[12.5px] text-ink-3">{office.name} · {f.practiceAreas.map((a) => AREA_LABEL[a]).join(" و") || "المجالات"}</p>
          <dl className="mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-ui bg-sand-2 text-[12.5px] [&>div]:bg-surface [&>div]:p-2">
            <div><dt className="text-ink-3">المكافأة</dt><dd className="num font-bold">{f.stipend ? money(f.stipend) : "بدون"}</dd></div>
            <div><dt className="text-ink-3">الساعات</dt><dd className="num font-bold">{f.hoursPerWeek}</dd></div>
            <div><dt className="text-ink-3">المقاعد</dt><dd className="num font-bold">{f.openings}</dd></div>
          </dl>
          {published && change && <p className="mt-3 rounded-ui bg-warn-wash p-2 text-[12.5px] text-warn">{applicants ? <>يرى <span className="num">{applicants}</span> متقدمين أن الشروط عُدّلت: </> : "يُسجَّل التعديل ظاهرًا: "}{change}</p>}
          <div className="mt-auto flex flex-col gap-2 pt-4">
            <button type="button" className="btn btn-primary" disabled={!valid} onClick={() => onSave(f, true)}>{published ? "احفظ ونشر التعديل" : "انشر الشروط"}</button>
            {!published && <button type="button" className="btn btn-secondary" disabled={f.practiceAreas.length === 0} onClick={() => onSave(f, false)}>احفظ مسودة</button>}
          </div>
        </aside>
      </div>
    </section>
  );
}

function ListField({ label, items, value, setValue, onChange, placeholder }: { label: string; items: string[]; value: string; setValue: (v: string) => void; onChange: (l: string[]) => void; placeholder: string }) {
  const add = () => { const v = value.trim(); if (v && !items.includes(v)) onChange([...items, v]); setValue(""); };
  return (
    <div className="text-[13.5px] md:col-span-3">
      <span className="font-semibold">{label}</span>
      <div className="mt-1 flex flex-wrap gap-1.5">{items.map((x) => <Chip key={x}>{x}<button type="button" className="ms-1" aria-label={`احذف ${x}`} onClick={() => onChange(items.filter((y) => y !== x))}><X size={12} aria-hidden="true" /></button></Chip>)}</div>
      <div className="mt-1.5 flex max-w-md gap-2"><input className="field" value={value} placeholder={placeholder} onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} /><button type="button" className="btn btn-secondary" onClick={add} disabled={!value.trim()}>أضف</button></div>
    </div>
  );
}
