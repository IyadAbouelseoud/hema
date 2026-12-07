"use client";
import Link from "next/link";
import { AlarmClock, ArrowLeft, ClipboardCheck, FileSignature, ListTodo, Search } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { OFFICES, PLANS, SUPERVISORS } from "@/lib/data/seed";
import { ESCALATION_LABEL, dateLabel, deadline, escalation, hostName, monthLabel, trainingYear, yearOneCoverage, AREA_LABEL } from "@/lib/domain/rules";
import { Avatar, Chip, IconBadge, Meter, PageHeader, Section, STAGE_TONE, Stat } from "@/components/ui";
import { CircularStrip } from "@/components/center";
import { isReady } from "@/components/shell/nav";


export default function OfficeHome() {
  const account = useAccount()!;
  const data = useStore();
  const now = appNow();
  const supervisor = SUPERVISORS.find((s) => s.id === account.refId)!;
  const office = OFFICES.find((o) => o.id === supervisor.officeId)!;
  const trainees = data.trainees.filter((t) => t.supervisorId === supervisor.id);
  const waiting = data.reports.filter((r) => r.status === "submitted" && trainees.some((t) => t.id === r.traineeId));
  const seats = data.seats.filter((s) => s.officeId === office.id);
  const registryCount = data.trainees.filter((t) => t.registryVisible && t.stage === "graduate").length;
  const signing = data.licenceApps.filter((a) => a.step === "supervisor" && trainees.some((t) => t.id === a.traineeId));
  const myTasks = data.tasks.filter((k) => trainees.some((t) => t.id === k.traineeId));
  const toReview = myTasks.filter((k) => k.status === "done").length;
  const overdue = myTasks.filter((k) => deadline(k, now).state === "overdue").length;
  const toSign = data.placements.filter((p) => p.status === "proposed" && ((!p.agreement?.home && trainees.some((t) => t.id === p.traineeId)) || (p.hostOfficeId === office.id && !p.agreement?.host))).length;
  const inbox = [
    { n: waiting.length, label: "تقارير شهرية بانتظار اعتمادك", href: "/office/trainees", icon: ClipboardCheck, tone: "info" as const, edge: "var(--color-info)" },
    { n: toReview, label: "مهام سلّمها المتدربون", href: "/office/tasks", icon: ListTodo, tone: "primary" as const, edge: "var(--color-primary)" },
    { n: overdue, label: "مهام تجاوزت موعدها", href: "/office/tasks", icon: AlarmClock, tone: "risk" as const, edge: "var(--color-risk)" },
    { n: toSign, label: "اتفاقيات تدريب تكميلي للتوقيع", href: data.placements.some((p) => p.hostOfficeId === office.id && p.status === "proposed") ? "#hosting" : "#coverage", icon: FileSignature, tone: "brick" as const, edge: "var(--color-brick)" },
  ].filter((x) => x.n > 0);

  return (
    <div>
      <PageHeader title="متابعة المتدربين"
        meta={<><Chip dot={false}>{office.name}</Chip><Chip dot={false}>{office.city}</Chip>{office.badge === "accredited" && <Chip tone="ok">مكتب معتمد</Chip>}</>}
        action={<>
          {isReady("/office/registry") && <Link href="/office/registry" className="btn btn-secondary"><Search size={16} aria-hidden="true" /> البحث في السجل</Link>}
          <Link href="/office/tasks?new=1" className="btn btn-primary"><ListTodo size={16} aria-hidden="true" /> مهمة جديدة</Link>
        </>} />
      <CircularStrip />

      <div className="kpis">
        <Stat tone={waiting.length ? "warn" : undefined} label="بانتظار اعتمادك" value={waiting.length} source="تقارير شهرية مرسلة" href="/office/trainees" />
        <Stat label="المتدربون لديك" value={<>{trainees.length}<span className="text-[15px] text-ink-3">/{supervisor.traineeCap}</span></>} source="الحد وفق المادة 30 من اللائحة التنفيذية" />
        <Stat label="مقاعد منشورة" value={seats.reduce((a, s) => a + s.openings, 0)} source="المصدر: مِراس" href="/office/seats" />
        <Stat label="متاحون في السجل" value={registryCount} source="خريجون أتاحوا ملفاتهم" href="/office/registry" />
      </div>

      {signing.map((a) => {
        const t = data.trainees.find((x) => x.id === a.traineeId)!;
        const approved = data.reports.filter((r) => r.traineeId === t.id && r.status === "approved").length;
        return (
          <section key={a.id} className="panel-deep mt-4 p-5" aria-label="إقرار إتمام التدريب">
            <div className="flex flex-wrap items-center gap-4">
              <Avatar name={t.name} size={48} />
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] text-[#E9B48F]">طلب رخصة بانتظار مراجعتك وإقرارك</p>
                <p className="text-[19px] font-bold">{t.name} أتمّ التدريب</p>
                <p className="text-[13px] text-white/70"><span className="num">24</span> شهرًا · <span className="num">{approved}</span> تقريرًا معتمدًا · كل بنود الخطة مكتملة · المصدر: مِراس وناجز</p>
              </div>
              <Link href={`/office/licence/${a.id}`} className="btn btn-light btn-lg">راجع ملف التدريب ثم أقرّ <ArrowLeft size={16} aria-hidden="true" /></Link>
            </div>
          </section>
        );
      })}

      {inbox.length > 0 && (
        <Section title="مطلوب منك" count={inbox.reduce((a, x) => a + x.n, 0)}>
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {inbox.map((x) => (
              <li key={x.label}>
                <Link href={x.href} className={`card card-link card-edge flex items-center gap-3 p-3.5`} style={{ "--edge": x.edge } as React.CSSProperties}>
                  <IconBadge icon={x.icon} tone={x.tone} />
                  <span className="min-w-0 flex-1"><span className="num block text-[22px] font-bold leading-none">{x.n}</span><span className="mt-1 block text-[13px] text-ink-2">{x.label}</span></span>
                  <ArrowLeft size={16} className="text-ink-3" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {(() => {
        const rows = trainees.filter((t) => t.planId && trainingYear(t, now) === 1).flatMap((t) =>
          yearOneCoverage(t, PLANS.find((p) => p.id === t.planId)!, office, data.placements).filter((c) => c.by !== "office").map((c) => ({ t, c })));
        if (!rows.length) return null;
        return (
          <Section className="scroll-mt-24" title="التأسيس الشامل: قضايا خارج مكتبك" count={rows.length} hint="يحضرها المتدرب لدى مكتب مضيف باتفاقية ثلاثية: يبقى موظفًا لديك، ويوقّع المشرف المضيف على جلساته، وتعتمد الهيئة الاتفاقية.">
            <ul id="coverage" className="grid gap-3 md:grid-cols-2">
              {[...new Set(rows.map((r) => r.t.id))].map((id) => {
                const mine = rows.filter((r) => r.t.id === id);
                const t = mine[0].t;
                const waiting = mine.filter(({ c }) => !c.placement).length;
                return (
                  <li key={id} className="card overflow-hidden">
                    <p className="flex items-center gap-2 border-b border-line-soft bg-bg/60 px-4 py-2.5">
                      <Avatar name={t.name} size={26} /><b className="flex-1">{t.name}</b>
                      {waiting > 0 ? <Chip tone="risk">{waiting} بانتظار اتفاقية</Chip> : <Chip tone="ok">كل الأنواع لها ترتيب</Chip>}
                    </p>
                    <ul className="divide-y divide-line-soft text-[13.5px]">
                      {mine.map(({ c }) => {
                        const tone = c.by === "placement" ? "info" : c.placement ? "warn" : "risk";
                        return (
                          <li key={c.item.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2.5">
                            <span className={`size-2 shrink-0 rounded-full ${tone === "info" ? "bg-info" : tone === "warn" ? "bg-warn" : "bg-risk"}`} aria-hidden="true" />
                            <span className="min-w-0 flex-1"><span className="font-semibold">{c.item.title}</span>
                              <span className="block text-[12px] text-ink-3">{c.by === "placement" ? `تكميلي لدى ${hostName(c.placement!, OFFICES)}` : c.placement ? `اتفاقية مع ${hostName(c.placement, OFFICES)}${c.placement.agreement?.home ? " · وقّعتَها" : ""}` : "لم تُقترح جهة بعد"}</span></span>
                            {c.placement?.status === "proposed" && !c.placement.agreement?.home && <Link href={`/office/agreements/${c.placement.id}`} className="btn btn-primary btn-sm">راجع ووقّع</Link>}
                            {c.placement && (c.placement.status !== "proposed" || c.placement.agreement?.home) && <Link href={`/office/agreements/${c.placement.id}`} className="btn btn-quiet btn-sm">الاتفاقية</Link>}
                          </li>
                        );
                      })}
                    </ul>
                  </li>
                );
              })}
            </ul>
          </Section>
        );
      })()}


      {(() => {
        const hosting = data.placements.filter((p) => p.hostOfficeId === office.id && p.status !== "done").sort((a, b) => a.from.localeCompare(b.from));
        if (!hosting.length) return null;
        return (
          <Section className="scroll-mt-24" title="متدربون زائرون (التدريب التكميلي)" count={hosting.length} hint="متدربون من مكاتب أخرى يحضرون جلسات هذا النوع لديك. تبقى علاقة العمل مع مكاتبهم، وتعتمد أنت جلساتهم.">
            <ul id="hosting" className="grid gap-3 md:grid-cols-2">
              {hosting.map((p) => {
                const t = data.trainees.find((x) => x.id === p.traineeId)!;
                const home = OFFICES.find((o) => o.id === t.officeId);
                const a = p.agreement!;
                const step = !a.conflictCleared ? "ارفع سجل التعارض" : !a.host ? "وقّع الاتفاقية" : undefined;
                return (
                  <li key={p.id} className="card card-edge p-4" style={{ "--edge": p.status === "proposed" ? "var(--color-brick)" : "var(--color-info)" } as React.CSSProperties}>
                    <div className="flex items-start gap-3">
                      <Avatar name={t.name} size={38} />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold">{t.name}</p>
                        <p className="text-[12.5px] text-ink-3">من {home?.name} · {AREA_LABEL[p.caseType]} · <span className="num">{dateLabel(p.from)}</span> إلى <span className="num">{dateLabel(p.to)}</span></p>
                      </div>
                      <Chip tone={p.status === "proposed" ? "warn" : p.status === "active" ? "info" : "neutral"}>{p.status === "proposed" ? "طلب استضافة" : p.status === "active" ? "جارٍ الآن" : "مجدول"}</Chip>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line-soft pt-3 text-[13px]">
                      <span className="text-ink-2">{p.status === "proposed" ? (step ? `مطلوب منك: ${step}` : "أكملت دورك. بانتظار بقية الأطراف واعتماد الهيئة.") : "اتفاقية معتمدة"}</span>
                      <Link href={`/office/agreements/${p.id}`} className={`btn btn-sm ${step ? "btn-primary" : "btn-secondary"}`}>{step ?? "الاتفاقية"} <ArrowLeft size={14} aria-hidden="true" /></Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Section>
        );
      })()}

      <Section title="المتدربون" count={trainees.length} action={isReady("/office/trainees") ? <Link href="/office/trainees" className="btn btn-quiet btn-sm">الكل <ArrowLeft size={14} aria-hidden="true" /></Link> : undefined}>
        <div className="card overflow-x-auto">
          <table className="dtable">
            <thead><tr><th>المتدرب</th><th>آخر تقرير</th><th className="hide-sm">النظري</th><th>الحالة</th></tr></thead>
            <tbody>
              {trainees.map((t) => {
                const e = escalation(t, data.reports, data.justifications, data.contacts, now);
                const last = data.reports.filter((r) => r.traineeId === t.id && r.status !== "draft").sort((a, b) => b.month.localeCompare(a.month))[0];
                return (
                  <tr key={t.id}>
                    <td><span className="flex items-center gap-2 font-semibold"><Avatar name={t.name} size={28} />{t.name}</span></td>
                    <td className="text-ink-2">{last ? monthLabel(last.month) : "لا يوجد"}</td>
                    <td className="hide-sm w-32"><span className="num text-[12px] text-ink-3">{t.theoretical.progressPct}%</span><Meter pct={t.theoretical.progressPct} /></td>
                    <td><Chip tone={STAGE_TONE[e.stage]}>{ESCALATION_LABEL[e.stage]}</Chip></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="مقاعدك المنشورة" count={seats.length} action={isReady("/office/seats") ? <Link href="/office/seats" className="btn btn-quiet btn-sm">إدارة المقاعد <ArrowLeft size={14} aria-hidden="true" /></Link> : undefined} hint="الشروط تُعلن قبل المقابلة ولا تتغير بعد القبول.">
        <ul className="grid gap-3 md:grid-cols-2">
          {seats.map((s) => (
            <li key={s.id} className="card p-4">
              <p className="font-bold">مقعد تدريب · {s.practiceAreas.map((a) => AREA_LABEL[a]).join(" و")}</p>
              <dl className="mt-2 grid grid-cols-3 gap-2 text-[14px]">
                <div><dt className="text-ink-3">المكافأة</dt><dd className="num font-semibold">{s.stipend.toLocaleString("en")} ر.س</dd></div>
                <div><dt className="text-ink-3">الساعات</dt><dd className="num font-semibold">{s.hoursPerWeek} أسبوعيًا</dd></div>
                <div><dt className="text-ink-3">يغلق</dt><dd className="num font-semibold">{dateLabel(s.closesAt)}</dd></div>
              </dl>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
