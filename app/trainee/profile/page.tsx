"use client";
import { useState } from "react";
import { Check, Eye, EyeOff, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { AREA_LABEL, SOURCE_LABEL, SPECIALIZATION_PICK_MONTH, YEAR_ONE_MONTHS, trainingMonth, trainingYear } from "@/lib/domain/rules";
import { OFFICES } from "@/lib/data/seed";
import type { PracticeArea, Trainee } from "@/lib/domain/types";
import { BrickBar, Chip, Explain, PageHeader, Section, SourceTag } from "@/components/ui";

const AVAIL: Record<Trainee["availability"], string> = { now: "متاح الآن", within_month: "متاح خلال شهر", training: "في التدريب" };
const CITIES = ["جدة", "الرياض", "الدمام", "مكة المكرمة", "المدينة المنورة", "أبها"];
const TRACKS: { key: Trainee["theoretical"]["track"]; title: string; body: string }[] = [
  { key: "sba", title: "الاعتماد المهني السعودي للقانونيين", body: "برنامج الهيئة السعودية للمحامين، ويُحتسب في الحد الأدنى من التدريب النظري." },
  { key: "jtc", title: "برنامج تطوير المحامين", body: "يقدّمه مركز التدريب العدلي بما لا يقل عن 100 ساعة." },
];

export default function ProfilePage() {
  const account = useAccount()!;
  const { trainees, updateTrainee } = useStore();
  const t = trainees.find((x) => x.id === account.refId)!;
  const [form, setForm] = useState({ city: t.city, skills: t.skills, interests: t.interests, availability: t.availability });
  const [skill, setSkill] = useState("");
  const [saved, setSaved] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify({ city: t.city, skills: t.skills, interests: t.interests, availability: t.availability });
  const inTraining = t.stage !== "graduate";

  const save = () => { updateTrainee(t.id, form); setSaved(true); };
  const toggleArea = (a: PracticeArea) => { setSaved(false); setForm({ ...form, interests: form.interests.includes(a) ? form.interests.filter((x) => x !== a) : [...form.interests, a] }); };
  const addSkill = () => { const v = skill.trim(); if (v && !form.skills.includes(v)) setForm({ ...form, skills: [...form.skills, v] }); setSkill(""); setSaved(false); };

  return (
    <div>
      <PageHeader title="ملفي في سجل المتدربين" purpose="ملفك المهني الذي تبحث فيه المكاتب عن متدربين دون إعلان وظيفة. أنت تقرر متى يظهر."
        action={<button type="button" className="btn btn-primary" disabled={!dirty} onClick={save}>احفظ التعديلات</button>} />
      {saved && !dirty && <p role="status" className="card mb-4 flex items-center gap-2 bg-ok-wash p-3 font-semibold text-ok"><Check size={18} aria-hidden="true" /> حُفظ ملفك. تراه المكاتب بالشكل الجديد{t.registryVisible ? "" : " حين تُظهره"}.</p>}

      <div className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[20px] font-bold">{t.name}</p>
            <p className="text-ink-2">{t.degree} · <span className="num">{t.graduationYear}</span>{t.gpa && <> · المعدل <span className="num" dir="ltr">{t.gpa}</span></>}</p>
            <p className="text-[13px] text-ink-3">الهوية <span className="num" dir="ltr">{t.nationalIdMasked}</span> · المؤهل من وزارة التعليم عبر النفاذ الوطني</p>
          </div>
          <label className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-ui border px-3 ${t.registryVisible ? "border-primary bg-primary-wash" : "border-line"}`}>
            {t.registryVisible ? <Eye size={18} className="text-primary" aria-hidden="true" /> : <EyeOff size={18} className="text-ink-3" aria-hidden="true" />}
            <span>
              <span className="block text-[14px] font-semibold">{t.registryVisible ? "ملفك ظاهر للمكاتب" : "ملفك مخفي عن المكاتب"}</span>
              <span className="block text-[12px] text-ink-3">{inTraining ? "يُخفى تلقائيًا أثناء التدريب" : "يمكنك إخفاؤه متى شئت"}</span>
            </span>
            <input type="checkbox" role="switch" className="size-5" checked={t.registryVisible} disabled={inTraining} onChange={(e) => updateTrainee(t.id, { registryVisible: e.target.checked })} />
          </label>
        </div>
      </div>

      <Section title="ما تراه المكاتب">
        <div className="card grid gap-5 p-5 md:grid-cols-2">
          <label className="block"><span className="font-semibold">المدينة</span>
            <select className="field mt-1" value={form.city} onChange={(e) => { setSaved(false); setForm({ ...form, city: e.target.value }); }}>
              {CITIES.map((c) => <option key={c}>{c}</option>)}
            </select></label>
          <fieldset>
            <legend className="font-semibold">التوفر</legend>
            <div className="mt-1 flex flex-wrap gap-2">
              {(inTraining ? ["training"] as const : ["now", "within_month"] as const).map((a) => (
                <label key={a} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-ui border px-3 ${form.availability === a ? "border-primary bg-primary-wash" : "border-line"}`}>
                  <input type="radio" name="avail" checked={form.availability === a} onChange={() => { setSaved(false); setForm({ ...form, availability: a }); }} /> {AVAIL[a]}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="md:col-span-2">
            <legend className="font-semibold">المجالات التي تريد التدرب فيها</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {(Object.keys(AREA_LABEL) as PracticeArea[]).filter((a) => a !== "general").map((a) => (
                <button key={a} type="button" aria-pressed={form.interests.includes(a)} onClick={() => toggleArea(a)}
                  className={`min-h-11 rounded-full border px-4 text-[14px] font-semibold ${form.interests.includes(a) ? "border-primary bg-primary-wash text-primary" : "border-line text-ink-2"}`}>
                  {AREA_LABEL[a]}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="md:col-span-2">
            <p className="font-semibold">المهارات</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {form.skills.map((s) => (
                <li key={s}><Chip>{s}<button type="button" aria-label={`احذف ${s}`} className="ms-1" onClick={() => { setSaved(false); setForm({ ...form, skills: form.skills.filter((x) => x !== s) }); }}><X size={14} aria-hidden="true" /></button></Chip></li>
              ))}
              {form.skills.length === 0 && <li className="text-ink-3">أضف مهارتين أو ثلاثًا تميّزك.</li>}
            </ul>
            <div className="mt-2 flex max-w-md gap-2">
              <input className="field" placeholder="مثال: صياغة العقود" value={skill} onChange={(e) => setSkill(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSkill(); } }} />
              <button type="button" className="btn btn-secondary" onClick={addSkill} disabled={!skill.trim()}>أضف</button>
            </div>
          </div>
        </div>
      </Section>

      <Section title="الدورات" hint="تُضاف تلقائيًا من مصدرها عند إكمالها.">
        <ul className="card divide-y divide-line">
          {t.courses.length === 0 && <li className="p-4 text-ink-2">لا دورات مسجلة بعد.</li>}
          {t.courses.map((c) => (
            <li key={c.title} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <span><span className="block font-semibold">{c.title}</span><span className="text-[13px] text-ink-3"><span className="num">{c.hours}</span> ساعة · المصدر: {SOURCE_LABEL[c.provider]}</span></span>
              <Chip tone={c.done ? "ok" : "warn"}>{c.done ? "مكتملة" : "جارية"}</Chip>
            </li>
          ))}
        </ul>
      </Section>

      {inTraining && <Specialization t={t} onPick={(a) => updateTrainee(t.id, { specialization: a })} />}

      <section id="readiness" className="mt-8 scroll-mt-24">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-bold">الحد الأدنى من التدريب النظري</h2>
            <p className="text-[14px] text-ink-2">متطلب للرخصة. أكمله أثناء بحثك عن مقعد لتصل إلى المكتب جاهزًا.</p>
          </div>
          <Explain term="مسار الجاهزية">يمكن إكمال التدريب النظري قبل بدء التدريب العملي. تُظهر المكاتب في السجل نسبة إكمالك، فيصبح ملفك أقوى في المطابقة.</Explain>
        </div>
        <div className="card p-5">
          <div className="flex items-baseline justify-between">
            <p className="num text-[28px] font-bold">{t.theoretical.progressPct}%</p>
            {t.theoretical.track !== "none" && <SourceTag source={t.theoretical.track} />}
          </div>
          <div className="mt-3"><BrickBar done={Math.round(t.theoretical.progressPct / 10)} total={10} label={`${t.theoretical.progressPct}% من التدريب النظري`} /></div>
          <fieldset className="mt-5">
            <legend className="font-semibold">المسار</legend>
            <div className="mt-2 grid gap-2 md:grid-cols-2">
              {TRACKS.map((tr) => (
                <label key={tr.key} className={`card flex cursor-pointer gap-3 p-4 ${t.theoretical.track === tr.key ? "border-primary bg-primary-wash" : ""}`}>
                  <input type="radio" name="track" className="mt-1" checked={t.theoretical.track === tr.key} disabled={t.theoretical.progressPct > 0 && t.theoretical.track !== tr.key}
                    onChange={() => updateTrainee(t.id, { theoretical: { track: tr.key, progressPct: t.theoretical.progressPct } })} />
                  <span><span className="block font-semibold">{tr.title}</span><span className="text-[14px] text-ink-2">{tr.body}</span></span>
                </label>
              ))}
            </div>
            {t.theoretical.progressPct > 0 && <p className="mt-2 text-[13px] text-ink-3">لا يتغير المسار بعد البدء فيه حتى لا تضيع ساعاتك.</p>}
          </fieldset>
        </div>
      </section>
    </div>
  );
}

function Specialization({ t, onPick }: { t: Trainee; onPick: (a: PracticeArea) => void }) {
  const now = appNow();
  const month = trainingMonth(t, now);
  const year = trainingYear(t, now);
  const office = OFFICES.find((o) => o.id === t.officeId);
  const open = month >= SPECIALIZATION_PICK_MONTH && year === 1;
  const areas = (Object.keys(AREA_LABEL) as PracticeArea[]).filter((a) => a !== "general");
  return (
    <section id="specialization" className="mt-8 scroll-mt-24">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-bold">تخصص السنة الثانية</h2>
          <p className="text-[14px] text-ink-2">بعد أن تحضر كل أنواع القضايا في السنة الأولى، تختار نوعًا تتعمق فيه في السنة الثانية.</p>
        </div>
        <Explain term="التخصص">بنود السنة الثانية (قضايا التخصص، والمرافعة فيه، ومذكراته) تُحتسب في المجال الذي تختاره. إن كان مكتبك لا يتعامل معه، تحضره لدى مكتب مضيف باتفاقية تعتمدها الهيئة.</Explain>
      </div>
      <div className="card p-5">
        <p className="text-[14px] text-ink-2">
          {year === 2 ? (t.specialization ? `أنت في السنة الثانية، وتخصصك ${AREA_LABEL[t.specialization]}.` : "أنت في السنة الثانية. اختر تخصصك مع مشرفك.")
            : open ? `أنت في الشهر ${month} من ${YEAR_ONE_MONTHS}. يمكنك الاختيار وتعديله حتى نهاية السنة الأولى.` : `يُتاح الاختيار من الشهر ${SPECIALIZATION_PICK_MONTH} من السنة الأولى. أنت الآن في الشهر ${month}.`}
        </p>
        <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="تخصص السنة الثانية">
          {areas.map((a) => {
            const on = t.specialization === a;
            const atOffice = office?.practiceAreas.includes(a);
            return (
              <button key={a} type="button" role="radio" aria-checked={on} disabled={!open && !(year === 2 && !t.specialization)} onClick={() => onPick(a)}
                className={`min-h-11 rounded-full border px-4 text-[14px] font-semibold disabled:opacity-60 ${on ? "border-primary bg-primary-wash text-primary" : "border-line text-ink-2"}`}>
                {AREA_LABEL[a]}{atOffice ? "" : " · تكميلي"}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-[13px] text-ink-3">«تكميلي» يعني أن مكتبك لا يتعامل مع هذا المجال، فتحضره لدى مكتب مضيف باتفاقية ثلاثية تعتمدها الهيئة.</p>
      </div>
    </section>
  );
}
