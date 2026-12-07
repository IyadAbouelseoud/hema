"use client";
import Link from "next/link";
import { ArrowLeft, CalendarDays, MapPin } from "lucide-react";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { INSPECTION_SECTIONS, OFFICES, PLANS, SUPERVISORS } from "@/lib/data/seed";
import { AREA_LABEL, ESCALATION_LABEL, OUTCOME_LABEL, RISK_INSPECT_AT, dateLabel, dayName, escalation, riskScore } from "@/lib/domain/rules";
import { Avatar, Chip, EmptyState, Meter, PageHeader, Section, Stat } from "@/components/ui";

export default function InspectorHome() {
  const account = useAccount()!;
  const s = useStore();
  const now = appNow();
  const mine = s.inspections.filter((v) => v.inspectorId === account.refId);
  const visits = mine.filter((v) => v.status === "scheduled").sort((a, b) => a.date.localeCompare(b.date) || b.riskAtAssign - a.riskAtAssign);
  const done = mine.filter((v) => v.status === "done").sort((a, b) => b.date.localeCompare(a.date));
  const awaiting = done.filter((v) => !v.decision).length;
  const year = String(now.getUTCFullYear());

  return (
    <div>
      <PageHeader title="زياراتي" purpose={`${account.orgName}. الزيارات مرتبة بالتاريخ ثم بدرجة المخاطر.`} />

      <div className="kpis" style={{ "--n": 3 } as React.CSSProperties}>
        <Stat label="زيارات مجدولة" value={visits.length} source="المصدر: الهيئة" />
        <Stat label={`منفّذة في ${year}`} value={done.filter((v) => v.date.startsWith(year)).length} source="المصدر: مِراس" href="/inspector/history" />
        <Stat label="بانتظار قرار الهيئة" value={awaiting} source="المصدر: مِراس" tone={awaiting ? "warn" : undefined} />
      </div>

      <Section title="الزيارات القادمة" count={visits.length}>
        {visits.length === 0 ? <EmptyState title="لا زيارات مسندة" body="حين تسند الهيئة زيارة إليك تظهر هنا مع سببها ودرجة المخاطر." /> : (
          <ul className="flex flex-col gap-4">
            {visits.map((v, i) => {
              const office = OFFICES.find((o) => o.id === v.officeId)!;
              const sups = SUPERVISORS.filter((x) => x.officeId === office.id);
              const team = s.trainees.filter((t) => t.officeId === office.id && t.stage === "training");
              const guests = s.placements.filter((p) => p.hostOfficeId === office.id && (p.status === "active" || p.status === "scheduled"));
              const risk = riskScore({ office, trainees: s.trainees, reports: s.reports, justifications: s.justifications, contacts: s.contacts, inspections: s.inspections, now, plans: PLANS, placements: s.placements });
              const last = s.inspections.filter((x) => x.officeId === office.id && x.status === "done").sort((a, b) => b.date.localeCompare(a.date))[0];
              const tone = risk.score >= RISK_INSPECT_AT ? "risk" : risk.score >= 30 ? "warn" : "primary";
              return (
                <li key={v.id} className="card overflow-hidden">
                  <div className="grid sm:grid-cols-[112px_minmax(0,1fr)]">
                    <div className="flex items-center gap-3 border-b border-line bg-sand px-4 py-3 sm:flex-col sm:justify-center sm:border-b-0 sm:border-e sm:py-5 sm:text-center">
                      <CalendarDays size={18} className="text-brick" aria-hidden="true" />
                      <span>
                        <span className="block text-[12px] text-ink-3">{dayName(v.date)}</span>
                        <span className="num block text-[28px] font-bold leading-none">{Number(v.date.slice(8))}</span>
                        <span className="block text-[12px] text-ink-2">{dateLabel(v.date).replace(/^\d+\s/, "")}</span>
                      </span>
                    </div>
                    <div className="p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-[18px] font-bold">{office.name}</p>
                          <p className="flex items-center gap-1 text-[13px] text-ink-2"><MapPin size={14} aria-hidden="true" /> {office.city} · ترخيص <span className="num" dir="ltr">{office.licenceNo}</span></p>
                        </div>
                        <div className="w-40">
                          <p className="flex justify-between text-[12px]"><span className="text-ink-3">مؤشرات المتابعة</span><span className="num font-bold">{risk.score}</span></p>
                          <div className="mt-1"><Meter pct={risk.score} tone={tone} /></div>
                        </div>
                      </div>
                      <p className="mt-3 rounded-ui bg-bg px-3 py-2 text-[14px]"><span className="font-semibold">سبب الزيارة: </span>{v.reason}</p>
                      {risk.factors.length > 0 && <ul className="mt-2 flex flex-wrap gap-1.5">{risk.factors.map((f) => <li key={f.label}><Chip tone="warn" dot={false}>{f.label}</Chip></li>)}</ul>}

                      <div className="mt-4 grid gap-4 md:grid-cols-2">
                        <div>
                          <p className="mb-2 text-[13px] font-bold">المتدربون في المكتب <span className="num font-normal text-ink-3">({team.length + guests.length})</span></p>
                          {team.length === 0 && guests.length === 0 ? <p className="text-[13px] text-ink-3">لا متدربين مسجلين حاليًا. تحقّق من سجل المشرف.</p> : (
                            <ul className="space-y-1.5">
                              {team.map((t) => {
                                const e = escalation(t, s.reports, s.justifications, s.contacts, now);
                                return (
                                  <li key={t.id} className="flex items-center gap-2 text-[13px]">
                                    <Avatar name={t.name} size={24} />
                                    <span className="min-w-0 flex-1 truncate font-semibold">{t.name}</span>
                                    <Chip tone={e.stage === "on_track" ? "ok" : e.stage === "referred" ? "risk" : "warn"} dot={false}>{ESCALATION_LABEL[e.stage]}</Chip>
                                  </li>
                                );
                              })}
                              {guests.map((p) => {
                                const t = s.trainees.find((x) => x.id === p.traineeId);
                                if (!t) return null;
                                return (
                                  <li key={p.id} className="flex items-center gap-2 text-[13px]">
                                    <Avatar name={t.name} size={24} />
                                    <span className="min-w-0 flex-1 truncate font-semibold">{t.name}</span>
                                    <Chip tone="info" dot={false}>زائر · {AREA_LABEL[p.caseType]}</Chip>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                          <p className="mt-2 text-[12.5px] text-ink-3">المشرفون: {sups.map((x) => x.name).join("، ") || "—"}</p>
                        </div>
                        <div>
                          <p className="mb-2 text-[13px] font-bold">ما ستراجعه</p>
                          <ol className="space-y-1 text-[13px]">
                            {INSPECTION_SECTIONS.map((sec, k) => (
                              <li key={sec.title} className="flex items-center gap-2">
                                <span className="num grid size-5 place-items-center rounded-full bg-primary-wash text-[11px] font-bold text-primary">{k + 1}</span>
                                <span className="flex-1">{sec.title}</span>
                                <span className="num text-ink-3">{sec.items.length} بنود</span>
                              </li>
                            ))}
                          </ol>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-3">
                        <p className="text-[12.5px] text-ink-3">
                          {last ? <>آخر زيارة <span className="num">{dateLabel(last.date)}</span> · {OUTCOME_LABEL[last.outcome!]}</> : "لم يُزر المكتب من قبل"}
                          {" · "}{office.practiceAreas.map((a) => AREA_LABEL[a]).join("، ")}
                        </p>
                        <Link href={`/inspector/visit/${v.id}`} className={`btn ${i === 0 ? "btn-primary" : "btn-secondary"}`}>ابدأ الزيارة <ArrowLeft size={18} aria-hidden="true" /></Link>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      {done.length > 0 && (
        <Section title="آخر النتائج" action={<Link href="/inspector/history" className="text-[14px] font-semibold text-primary">كل الزيارات</Link>}>
          <ul className="grid gap-3 md:grid-cols-2">
            {done.slice(0, 2).map((v) => {
              const o = OFFICES.find((x) => x.id === v.officeId)!;
              return (
                <li key={v.id}>
                  <Link href={`/inspector/visit/${v.id}`} className="card flex items-center justify-between gap-3 p-4 hover:border-primary">
                    <span><span className="block font-semibold">{o.name}</span><span className="num text-[13px] text-ink-3">{dateLabel(v.date)}</span></span>
                    <span className="flex flex-col items-end gap-1">
                      <Chip tone={v.outcome === "compliant" ? "ok" : v.outcome === "notes" ? "warn" : "risk"}>{OUTCOME_LABEL[v.outcome!]}</Chip>
                      <span className="text-[12px] text-ink-3">{v.decision ? "قررت الهيئة" : "بانتظار قرار الهيئة"}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Section>
      )}
    </div>
  );
}
