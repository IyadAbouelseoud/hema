"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { BadgeCheck, BookOpen, Briefcase, Check, Eye, GraduationCap, Languages, MapPin, Pencil, Plus, Trash2, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import {
  AREA_LABEL, EXPERIENCE_LABEL, SOURCE_LABEL, SPECIALIZATION_PICK_MONTH, YEAR_ONE_MONTHS, dateLabel, hostName, monthLabel, profileChecks,
  trainingMonth, trainingYear,
} from "@/lib/domain/rules";
import { OFFICES, SUPERVISORS } from "@/lib/data/seed";
import type { ExperienceEntry, PracticeArea, Trainee } from "@/lib/domain/types";
import { Avatar, Chip, Explain, IconBadge, PageHeader, Ring, Section, Toggle } from "@/components/ui";

const AVAIL: Record<Trainee["availability"], string> = { now: "متاح الآن", within_month: "متاح خلال شهر", training: "في التدريب" };
const CITIES = ["جدة", "الرياض", "الدمام", "مكة المكرمة", "المدينة المنورة", "أبها"];
const AREAS = (Object.keys(AREA_LABEL) as PracticeArea[]).filter((a) => a !== "general");
const uid = () => Math.random().toString(36).slice(2, 8);

export default function ProfilePage() {
  const account = useAccount()!;
  const { trainees, updateTrainee, log } = useStore();
  const t = trainees.find((x) => x.id === account.refId)!;
  const inTraining = t.stage !== "graduate";
  const checks = profileChecks(t);
  const pct = Math.round((checks.filter((c) => c.done).length / checks.length) * 100);
  const save = (patch: Partial<Trainee>, what: string) => {
    updateTrainee(t.id, patch);
    void log({ actor: t.name, role: "trainee", action: `تحديث السجل المهني: ${what}`, refId: t.id, payload: patch });
  };

  return (
    <div>
      <PageHeader title="سجلّي المهني" purpose={inTraining ? "مؤهلك وخبرتك وسجل تدريبك من مصادره" : "ما تراه المكاتب في سجل المتدربين"} />

      <div className="grid items-start gap-6 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <div className="card overflow-hidden">
            <div className="h-16 bg-deep" style={{ backgroundImage: "var(--lattice)", backgroundSize: "56px 56px" }} />
            <div className="-mt-8 flex flex-wrap items-end gap-4 px-5 pb-5">
              <span className="rounded-full ring-4 ring-surface"><Avatar name={t.name} size={72} /></span>
              <div className="min-w-0 flex-1 pt-9">
                <p className="text-[21px] font-bold leading-tight">{t.name}</p>
                <p className="text-[13.5px] text-ink-2">{t.degree} · <span className="num">{t.graduationYear}</span>{t.gpa && <> · المعدل <span className="num" dir="ltr">{t.gpa}</span></>}</p>
              </div>
              <span className="flex items-center gap-1.5 rounded-full bg-ok-wash px-3 py-1 text-[12.5px] font-semibold text-ok"><BadgeCheck size={15} aria-hidden="true" /> المؤهل موثّق من وزارة التعليم</span>
            </div>
          </div>

          <About t={t} save={save} />
          <AreasAndSkills t={t} save={save} />
          <Experience t={t} save={save} />

          <Section title="الدورات" hint="تُضاف تلقائيًا من مصدرها عند إكمالها.">
            <ul className="card divide-y divide-line-soft">
              {t.courses.length === 0 && <li className="p-4 text-ink-2">لا دورات مسجلة بعد.</li>}
              {t.courses.map((c) => (
                <li key={c.title} className="flex flex-wrap items-center gap-3 p-4">
                  <IconBadge icon={BookOpen} tone="gold" />
                  <span className="min-w-0 flex-1"><span className="block font-semibold">{c.title}</span><span className="text-[13px] text-ink-3"><span className="num">{c.hours}</span> ساعة · المصدر: {SOURCE_LABEL[c.provider]}</span></span>
                  <Chip tone={c.done ? "ok" : "warn"}>{c.done ? "مكتملة" : "جارية"}</Chip>
                </li>
              ))}
            </ul>
          </Section>

          {inTraining && <TrainingRecord t={t} />}
          {inTraining && <Specialization t={t} onPick={(a) => save({ specialization: a }, "التخصص")} />}
        </div>

        <aside className="space-y-4 xl:sticky xl:top-20">
          <div className="card p-4">
            <div className="flex items-center gap-4">
              <Ring pct={pct} size={60}><span className="num text-[14px] font-bold">{pct}%</span></Ring>
              <div><p className="font-bold">اكتمال السجل</p><p className="text-[12.5px] text-ink-3">ملف مكتمل يظهر أعلى في بحث المكاتب</p></div>
            </div>
            <ul className="mt-3 space-y-1.5 text-[13.5px]">
              {checks.map((c) => (
                <li key={c.key} className={`flex items-center gap-2 ${c.done ? "text-ink-3 line-through decoration-ink-3/40" : "font-semibold"}`}>
                  <span className={`grid size-5 place-items-center rounded-full ${c.done ? "bg-ok text-white" : "border-2 border-dashed border-ink-3/50"}`}>{c.done && <Check size={12} aria-hidden="true" />}</span>{c.label}
                </li>
              ))}
            </ul>
          </div>

          <div className="card p-4">
            <div className="flex items-center justify-between gap-3">
              <span><span className="block font-bold">ظاهر في السجل</span><span className="block text-[12px] text-ink-3">{inTraining ? "يُخفى تلقائيًا أثناء التدريب" : "تراك المكاتب وتدعوك لمقابلة"}</span></span>
              <Toggle on={t.registryVisible} disabled={inTraining} label="إظهار ملفي للمكاتب" onChange={(v) => save({ registryVisible: v }, v ? "إظهار الملف" : "إخفاء الملف")} />
            </div>
          </div>

          {!inTraining && (
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-3"><Eye size={14} aria-hidden="true" /> كما تراه المكاتب</p>
              <div className="card p-4">
                <div className="flex items-center gap-3"><Avatar name={t.name} size={40} /><span><span className="block font-bold">{t.name}</span><span className="text-[12.5px] text-ink-3">{t.city} · {AVAIL[t.availability]}</span></span></div>
                {t.headline && <p className="mt-3 text-[13.5px]">{t.headline}</p>}
                <p className="mt-3 flex flex-wrap gap-1.5">{t.interests.map((a) => <Chip key={a} tone="primary">{AREA_LABEL[a]}</Chip>)}</p>
                <p className="mt-2 text-[12.5px] text-ink-2">{t.skills.join(" · ")}</p>
                <p className="mt-3 border-t border-line-soft pt-2 text-[12px] text-ink-3">التدريب النظري <span className="num font-semibold text-ink-2">{t.theoretical.progressPct}%</span>{t.gpa && <> · المعدل <span className="num" dir="ltr">{t.gpa}</span></>}</p>
              </div>
              <Link href="/trainee/readiness" className="btn btn-soft btn-sm mt-3 w-full"><GraduationCap size={14} aria-hidden="true" /> مسار الجاهزية</Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

type Save = (patch: Partial<Trainee>, what: string) => void;

/** A card with a view mode and an edit mode. */
function Editable({ title, view, edit, onSave, valid = true }: { title: string; view: ReactNode; edit: (close: () => void) => ReactNode; onSave: () => void; valid?: boolean }) {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  return (
    <Section title={title} action={!open ? <button type="button" className="btn btn-quiet btn-sm" onClick={() => { setOpen(true); setSaved(false); }}><Pencil size={14} aria-hidden="true" /> تعديل</button> : undefined}>
      <div className={`card p-4 ${open ? "ring-2 ring-primary/30" : ""}`}>
        {open ? (
          <>
            {edit(() => setOpen(false))}
            <div className="mt-4 flex gap-2 border-t border-line-soft pt-3">
              <button type="button" className="btn btn-primary btn-sm" disabled={!valid} onClick={() => { onSave(); setOpen(false); setSaved(true); }}><Check size={14} aria-hidden="true" /> حفظ</button>
              <button type="button" className="btn btn-quiet btn-sm" onClick={() => setOpen(false)}>إلغاء</button>
            </div>
          </>
        ) : view}
        {saved && !open && <p role="status" className="flash mt-3 rounded-ui px-2 py-1 text-[12.5px] font-semibold text-ok">حُفظ</p>}
      </div>
    </Section>
  );
}

function About({ t, save }: { t: Trainee; save: Save }) {
  const inTraining = t.stage !== "graduate";
  const [f, setF] = useState({ headline: t.headline ?? "", city: t.city, availability: t.availability, languages: (t.languages ?? []).join("، ") });
  return (
    <Editable title="النبذة" onSave={() => save({ headline: f.headline.trim(), city: f.city, availability: f.availability, languages: f.languages.split(/[،,]/).map((x) => x.trim()).filter(Boolean) }, "النبذة")}
      view={<div className="space-y-3">
        <p className={t.headline ? "text-[15px]" : "text-ink-3"}>{t.headline || "اكتب سطرًا واحدًا عمّا تبحث عنه وما تجيده."}</p>
        <p className="flex flex-wrap gap-x-5 gap-y-1 text-[13.5px] text-ink-2">
          <span className="flex items-center gap-1.5"><MapPin size={14} className="text-ink-3" aria-hidden="true" />{t.city}</span>
          <span className="flex items-center gap-1.5"><Briefcase size={14} className="text-ink-3" aria-hidden="true" />{AVAIL[t.availability]}</span>
          {!!t.languages?.length && <span className="flex items-center gap-1.5"><Languages size={14} className="text-ink-3" aria-hidden="true" />{t.languages.join("، ")}</span>}
        </p>
      </div>}
      edit={() => (
        <div className="grid gap-3 md:grid-cols-2">
          <label className="text-[13.5px] md:col-span-2"><span className="font-semibold">نبذة قصيرة</span>
            <input className="field mt-1" maxLength={120} value={f.headline} onChange={(e) => setF({ ...f, headline: e.target.value })} placeholder="مثال: خريج قانون أبحث عن مقعد في التجاري بجدة." />
            <span className="num mt-1 block text-[11.5px] text-ink-3">{f.headline.length}/120</span></label>
          <label className="text-[13.5px]"><span className="font-semibold">المدينة</span>
            <select className="field mt-1" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })}>{CITIES.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="text-[13.5px]"><span className="font-semibold">اللغات</span>
            <input className="field mt-1" value={f.languages} onChange={(e) => setF({ ...f, languages: e.target.value })} placeholder="العربية، الإنجليزية" /></label>
          {!inTraining && (
            <fieldset className="md:col-span-2"><legend className="text-[13.5px] font-semibold">التوفر</legend>
              <div className="seg mt-1">{(["now", "within_month"] as const).map((a) => <button key={a} type="button" aria-pressed={f.availability === a} onClick={() => setF({ ...f, availability: a })}>{AVAIL[a]}</button>)}</div>
            </fieldset>
          )}
        </div>
      )} />
  );
}

function AreasAndSkills({ t, save }: { t: Trainee; save: Save }) {
  const [interests, setInterests] = useState(t.interests);
  const [skills, setSkills] = useState(t.skills);
  const [skill, setSkill] = useState("");
  const add = () => { const v = skill.trim(); if (v && !skills.includes(v)) setSkills([...skills, v]); setSkill(""); };
  return (
    <Editable title="المجالات والمهارات" valid={interests.length > 0} onSave={() => save({ interests, skills }, "المجالات والمهارات")}
      view={<div>
        <p className="flex flex-wrap gap-1.5">{t.interests.map((a) => <span key={a} className="rounded-full bg-deep px-3 py-1 text-[13px] font-semibold text-white">{AREA_LABEL[a]}</span>)}</p>
        <p className="mt-3 flex flex-wrap gap-1.5">{t.skills.map((s) => <Chip key={s}>{s}</Chip>)}{t.skills.length === 0 && <span className="text-ink-3">لا مهارات بعد.</span>}</p>
      </div>}
      edit={() => (
        <div>
          <p className="text-[13.5px] font-semibold">المجالات التي تريد التدرب فيها</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {AREAS.map((a) => <button key={a} type="button" className="pick" aria-pressed={interests.includes(a)} onClick={() => setInterests(interests.includes(a) ? interests.filter((x) => x !== a) : [...interests, a])}>{interests.includes(a) && <Check size={14} aria-hidden="true" />}{AREA_LABEL[a]}</button>)}
          </div>
          <p className="mt-4 text-[13.5px] font-semibold">المهارات</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {skills.map((s) => <li key={s}><Chip>{s}<button type="button" aria-label={`احذف ${s}`} className="ms-1" onClick={() => setSkills(skills.filter((x) => x !== s))}><X size={13} aria-hidden="true" /></button></Chip></li>)}
          </ul>
          <div className="mt-2 flex max-w-md gap-2">
            <input className="field" placeholder="مثال: صياغة العقود" value={skill} onChange={(e) => setSkill(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} />
            <button type="button" className="btn btn-secondary" onClick={add} disabled={!skill.trim()}>أضف</button>
          </div>
        </div>
      )} />
  );
}

const EMPTY: ExperienceEntry = { id: "", kind: "internship", title: "", org: "", from: "", to: "", note: "" };

function Experience({ t, save }: { t: Trainee; save: Save }) {
  const list = [...(t.experience ?? [])].sort((a, b) => b.from.localeCompare(a.from));
  const [form, setForm] = useState<ExperienceEntry | null>(null);
  const valid = form && form.title.trim() && form.org.trim() && /^\d{4}-\d{2}$/.test(form.from) && (!form.to || form.to >= form.from);
  const commit = () => {
    if (!form || !valid) return;
    const entry = { ...form, id: form.id || `x-${uid()}`, to: form.to || undefined, note: form.note?.trim() || undefined };
    save({ experience: [...(t.experience ?? []).filter((x) => x.id !== entry.id), entry] }, "الخبرة");
    setForm(null);
  };
  return (
    <Section title="الخبرة والأنشطة" count={list.length} action={!form ? <button type="button" className="btn btn-soft btn-sm" onClick={() => setForm({ ...EMPTY })}><Plus size={14} aria-hidden="true" /> أضف</button> : undefined}>
      <div className="card">
        {form && (
          <div className="grid gap-3 border-b border-line-soft bg-bg/60 p-4 md:grid-cols-2">
            <fieldset className="md:col-span-2"><legend className="text-[13.5px] font-semibold">النوع</legend>
              <div className="mt-1 flex flex-wrap gap-1.5">{(Object.keys(EXPERIENCE_LABEL) as ExperienceEntry["kind"][]).map((k) => <button key={k} type="button" className="pick" aria-pressed={form.kind === k} onClick={() => setForm({ ...form, kind: k })}>{EXPERIENCE_LABEL[k]}</button>)}</div></fieldset>
            <label className="text-[13.5px]"><span className="font-semibold">المسمى</span><input className="field mt-1" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
            <label className="text-[13.5px]"><span className="font-semibold">الجهة</span><input className="field mt-1" value={form.org} onChange={(e) => setForm({ ...form, org: e.target.value })} /></label>
            <label className="text-[13.5px]"><span className="font-semibold">من</span><input type="month" dir="ltr" className="field num mt-1" value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} /></label>
            <label className="text-[13.5px]"><span className="font-semibold">إلى <span className="font-normal text-ink-3">(اتركه فارغًا إن كان مستمرًا)</span></span><input type="month" dir="ltr" className="field num mt-1" value={form.to ?? ""} onChange={(e) => setForm({ ...form, to: e.target.value })} /></label>
            <label className="text-[13.5px] md:col-span-2"><span className="font-semibold">نتيجة أو تفصيل <span className="font-normal text-ink-3">(اختياري)</span></span><input className="field mt-1" value={form.note ?? ""} onChange={(e) => setForm({ ...form, note: e.target.value })} /></label>
            <div className="flex gap-2 md:col-span-2">
              <button type="button" className="btn btn-primary btn-sm" disabled={!valid} onClick={commit}><Check size={14} aria-hidden="true" /> {form.id ? "حفظ التعديل" : "أضف إلى السجل"}</button>
              <button type="button" className="btn btn-quiet btn-sm" onClick={() => setForm(null)}>إلغاء</button>
            </div>
          </div>
        )}
        {list.length === 0 && !form && <p className="p-4 text-ink-3">أضف تدريبًا صيفيًا أو تطوعًا أو مسابقة محكمة صورية.</p>}
        <ol className="divide-y divide-line-soft">
          {list.map((x) => (
            <li key={x.id} className="group flex gap-3 p-4">
              <span className="mt-1 h-auto w-1 shrink-0 rounded-full bg-gold/60" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{x.title} <span className="font-normal text-ink-2">· {x.org}</span></p>
                <p className="text-[12.5px] text-ink-3">{EXPERIENCE_LABEL[x.kind]} · <span className="num">{monthLabel(x.from)}</span> – {x.to ? <span className="num">{monthLabel(x.to)}</span> : "مستمر"}</p>
                {x.note && <p className="mt-1 text-[13.5px] text-ink-2">{x.note}</p>}
              </div>
              <span className="flex shrink-0 gap-1 opacity-70 group-hover:opacity-100">
                <button type="button" className="btn btn-quiet btn-icon" aria-label={`عدّل ${x.title}`} onClick={() => setForm({ ...x, to: x.to ?? "" })}><Pencil size={15} aria-hidden="true" /></button>
                <button type="button" className="btn btn-quiet btn-icon text-risk hover:bg-risk-wash" aria-label={`احذف ${x.title}`} onClick={() => save({ experience: (t.experience ?? []).filter((e) => e.id !== x.id) }, "حذف خبرة")}><Trash2 size={15} aria-hidden="true" /></button>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}

/** Read-only: what the platform knows from Najiz, the authority and the reports. The trainee cannot edit it. */
function TrainingRecord({ t }: { t: Trainee }) {
  const { reports, placements } = useStore();
  const office = OFFICES.find((o) => o.id === t.officeId);
  const sup = SUPERVISORS.find((s) => s.id === t.supervisorId);
  const approved = reports.filter((r) => r.traineeId === t.id && r.status === "approved").length;
  const mine = placements.filter((p) => p.traineeId === t.id).sort((a, b) => a.from.localeCompare(b.from));
  const rows: { at: string; title: string; body: string; src: string }[] = [
    { at: t.najizRegisteredAt ?? t.startDate ?? "", title: `بداية التدريب لدى ${office?.name}`, body: `بإشراف ${sup?.name} · سُجّل في ناجز`, src: "ناجز" },
    ...mine.map((p) => ({ at: p.from, title: `تدريب تكميلي: ${AREA_LABEL[p.caseType]}`, body: `${hostName(p, OFFICES)}${p.hostSupervisor ? ` بإشراف ${p.hostSupervisor}` : ""} · حتى ${dateLabel(p.to)}`, src: "الهيئة" })),
  ].filter((r) => r.at).sort((a, b) => b.at.localeCompare(a.at));
  return (
    <Section title="سجل التدريب" hint="من ناجز والهيئة وتقاريرك المعتمدة. لا يُعدَّل يدويًا." action={<span className="text-[12.5px] text-ink-3"><span className="num font-semibold text-ink-2">{approved}</span> تقريرًا معتمدًا</span>}>
      <ol className="card relative space-y-0 p-4">
        {rows.map((r, i) => (
          <li key={i} className="relative flex gap-3 pb-4 last:pb-0">
            <span className="flex flex-col items-center"><span className={`mt-1.5 size-2.5 rounded-full ${i === 0 ? "bg-brick" : "bg-primary"}`} />{i < rows.length - 1 && <span className="mt-1 w-px flex-1 bg-line" />}</span>
            <span className="min-w-0 flex-1"><span className="block font-semibold">{r.title}</span><span className="block text-[12.5px] text-ink-3"><span className="num">{dateLabel(r.at)}</span> · {r.body} · المصدر: {r.src}</span></span>
          </li>
        ))}
      </ol>
    </Section>
  );
}

function Specialization({ t, onPick }: { t: Trainee; onPick: (a: PracticeArea) => void }) {
  const now = appNow();
  const month = trainingMonth(t, now);
  const year = trainingYear(t, now);
  const office = OFFICES.find((o) => o.id === t.officeId);
  const open = month >= SPECIALIZATION_PICK_MONTH && year === 1;
  return (
    <section id="specialization" className="mt-6 scroll-mt-24">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[15px] font-bold">تخصص السنة الثانية</h2>
        <Explain term="التخصص">بنود السنة الثانية (قضايا التخصص، والمرافعة فيه، ومذكراته) تُحتسب في المجال الذي تختاره. إن كان مكتبك لا يتعامل معه، تحضره لدى مكتب مضيف باتفاقية تعتمدها الهيئة.</Explain>
      </div>
      <div className="card-sand p-4">
        <p className="text-[14px] text-ink-2">
          {year === 2 ? (t.specialization ? `تخصصك ${AREA_LABEL[t.specialization]}.` : "اختر تخصصك مع مشرفك.")
            : open ? `الشهر ${month} من ${YEAR_ONE_MONTHS}. يمكنك الاختيار وتعديله حتى نهاية السنة الأولى.` : `يُتاح الاختيار من الشهر ${SPECIALIZATION_PICK_MONTH}. أنت في الشهر ${month}.`}
        </p>
        <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="تخصص السنة الثانية">
          {AREAS.map((a) => {
            const on = t.specialization === a;
            return (
              <button key={a} type="button" role="radio" aria-checked={on} className="pick disabled:opacity-60" disabled={!open && !(year === 2 && !t.specialization)} onClick={() => onPick(a)}>
                {on && <Check size={14} aria-hidden="true" />}{AREA_LABEL[a]}{office?.practiceAreas.includes(a) ? "" : <span className="text-[11px] opacity-70">· تكميلي</span>}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
