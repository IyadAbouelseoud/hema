"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Check, MapPinned, MessagesSquare } from "lucide-react";
import { useCorrespondence } from "@/components/messages";
import { threadMessages } from "@/lib/threads";
import { useStore } from "@/lib/store";
import { appNow, useAccount } from "@/lib/session";
import { Attachments } from "@/components/attachments";
import { INSPECTION_CHECKLIST, OFFICES, PLANS } from "@/lib/data/seed";
import {
  ESCALATION_LABEL, OUTCOME_LABEL, REFERRAL_MONTHS, REPORT_DUE_DAY, RISK_INSPECT_AT, dateLabel, escalation, isoDay, monthLabel, riskScore,
} from "@/lib/domain/rules";
import type { Office } from "@/lib/domain/types";
import { Chip, EmptyState, Explain, PageHeader, STAGE_TONE, Section } from "@/components/ui";

const uid = () => Math.random().toString(36).slice(2, 8);
const LADDER = [
  { k: "late", t: "تقرير متأخر", d: `لم يصل التقرير بعد ${REPORT_DUE_DAY} من الشهر التالي. يُذكَّر المتدرب والمشرف.` },
  { k: "justification_requested", t: "طُلب تبرير", d: "شهران دون تقرير أو تواصل. يُطلب تبرير مكتوب." },
  { k: "referred", t: "مُحال للهيئة", d: `${REFERRAL_MONTHS} أشهر دون تقرير أو تواصل أو تبرير. يقيّم مختص الهيئة ويقرر الزيارة.` },
] as const;

/** Missing months as a row of tiles: the gap reads at a glance. */
function MonthTrail({ months }: { months: string[] }) {
  return (
    <ol className="mt-3 flex flex-wrap gap-1" aria-label="الأشهر دون تقرير">
      {months.map((m) => <li key={m} className="rounded-[4px] border border-risk/25 bg-risk-wash px-2 py-0.5 text-[12px] font-semibold text-risk">{monthLabel(m)}</li>)}
    </ol>
  );
}

export default function Escalations() {
  const account = useAccount()!;
  const s = useStore();
  const now = appNow();
  const [flash, setFlash] = useState("");
  const c = useCorrespondence(account);

  const cases = s.trainees.filter((t) => t.stage === "training")
    .map((t) => ({ t, e: escalation(t, s.reports, s.justifications, s.contacts, now) }))
    .filter(({ e }) => e.stage !== "on_track")
    .sort((a, b) => b.e.silentMonths - a.e.silentMonths);
  const risk = OFFICES.map((office) => ({ office, ...riskScore({ office, trainees: s.trainees, reports: s.reports, justifications: s.justifications, contacts: s.contacts, inspections: s.inspections, now, plans: PLANS, placements: s.placements }) }))
    .sort((a, b) => b.score - a.score);
  const scheduled = (officeId: string) => s.inspections.find((i) => i.officeId === officeId && i.status === "scheduled");
  const lastDone = (officeId: string) => s.inspections.filter((i) => i.officeId === officeId && i.status === "done").sort((a, b) => b.date.localeCompare(a.date))[0];

  const assign = (office: Office, reason: string, score: number) => {
    const id = `v-${uid()}`;
    s.addInspection({
      id, officeId: office.id, inspectorId: "insp-1", reason, riskAtAssign: score, date: isoDay(now), status: "scheduled",
      checklist: INSPECTION_CHECKLIST.map((q, i) => ({ id: `q${i + 1}`, question: q })),
    });
    void s.log({ actor: account.name, role: "authority", action: "إسناد زيارة ميدانية", refId: id, payload: { office: office.id, reason, score } });
    setFlash(`أُسندت زيارة إلى ${office.name}. تظهر الآن في زياراتي لدى المفتش ياسر البقمي.`);
  };
  const decide = (id: string, office: string, action: "close" | "follow_up_visit" | "notice") => {
    s.updateInspection(id, { decision: { by: account.name, at: now.toISOString(), action } });
    void s.log({ actor: account.name, role: "authority", action: "قرار على نتيجة زيارة", refId: id, payload: { action } });
    setFlash(`سُجّل القرار على زيارة ${office}.`);
  };
  const results = s.inspections.filter((i) => i.status === "done" && !i.decision);

  return (
    <div>
      <PageHeader title="المتابعة والتفتيش" purpose="انقطاع التقارير، وردود الطرفين، وأولوية الزيارات" />

      <ol className="grid gap-px overflow-hidden rounded-ui border border-line bg-line md:grid-cols-3" aria-label="قاعدة التصعيد">
        {LADDER.map((l, i) => (
          <li key={l.k} className="bg-surface p-4">
            <p className="flex items-center gap-2 font-bold"><span className="num grid size-7 place-items-center rounded-[3px] bg-brick text-[13px] text-white">{i + 1}</span>{l.t}</p>
            <p className="mt-1 text-[14px] text-ink-2">{l.d}</p>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-[13px] text-ink-3">التبرير يوقف التصعيد ولا يحذف السجل.</p>

      {flash && <p role="status" className="mt-5 flex items-center gap-2 rounded-ui bg-ok-wash p-3 font-semibold text-ok"><Check size={18} aria-hidden="true" /> {flash}</p>}

      <Section title={`حالات تحتاج قرارًا (${cases.length})`}>
        {cases.length === 0 ? <EmptyState title="لا حالات متأخرة" body="كل المتدربين أرسلوا تقاريرهم أو قدّموا تبريرًا." /> : (
          <ul className="flex flex-col gap-3">
            {cases.map(({ t, e }) => {
              const office = OFFICES.find((o) => o.id === t.officeId)!;
              const sched = scheduled(office.id);
              const visited = lastDone(office.id);
              const recent = visited && visited.date >= isoDay(new Date(now.getTime() - 30 * 864e5)) ? visited : undefined;
              return (
                <li key={t.id} className="card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-bold">{t.name} <span className="font-normal text-ink-2">· {office.name}</span></p>
                                            <p className="text-[13px] text-ink-3">{e.silentMonths === 1 ? "شهر واحد" : e.silentMonths === 2 ? "شهران" : <><span className="num">{e.silentMonths}</span> أشهر</>} دون تقرير أو تواصل أو تبرير · المصدر: مِراس</p>
                    </div>
                    <Chip tone={STAGE_TONE[e.stage]}>{ESCALATION_LABEL[e.stage]}</Chip>
                  </div>
                  <MonthTrail months={e.missing} />
                  {(() => {
                    const th = s.threads.filter((x) => x.traineeId === t.id && x.kind === "justification").sort((x, y) => y.createdAt.localeCompare(x.createdAt))[0];
                    const msgs = th ? threadMessages(th, s.messages) : [];
                    const said = (role: "trainee" | "office") => msgs.some((m) => m.role === role);
                    return (
                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line-soft pt-3">
                        {th ? (
                          <span className="me-auto flex flex-wrap items-center gap-1.5 text-[13px] text-ink-2">
                            <MessagesSquare size={15} className="text-ink-3" aria-hidden="true" /> طُلب تبرير {dateLabel(th.createdAt)}
                            <Chip tone={said("trainee") ? "ok" : "neutral"}>المتدرب: {said("trainee") ? "ردّ" : "لم يرد"}</Chip>
                            <Chip tone={said("office") ? "ok" : "neutral"}>المكتب: {said("office") ? "ردّ" : "لم يرد"}</Chip>
                            {th.decision && <Chip tone="info">قرار: {dateLabel(th.decision.at)}</Chip>}
                          </span>
                        ) : <span className="me-auto text-[13px] text-ink-3">لم يُطلب تبرير بعد.</span>}
                        {e.stage === "referred" && recent && !sched && <Chip tone={recent.outcome === "compliant" ? "ok" : recent.outcome === "notes" ? "warn" : "risk"}>زيارة منجزة {dateLabel(recent.date)} · {OUTCOME_LABEL[recent.outcome!]}</Chip>}
                        {sched && <Chip tone="info"><MapPinned size={14} aria-hidden="true" /> زيارة مجدولة {dateLabel(sched.date)}</Chip>}
                        {!th && <button type="button" className="btn btn-secondary" onClick={() => { c.requestJustification(t.id, e.missing); setFlash(`أُرسل طلب التبرير إلى ${t.name} وإلى ${office.name}. يظهر ردّهما في ملف المتابعة.`); }}>اطلب تبريرًا من الطرفين</button>}
                        <Link href={`/authority/escalations/${t.id}`} className="btn btn-primary">افتح ملف المتابعة <ArrowLeft size={16} aria-hidden="true" /></Link>
                      </div>
                    );
                  })()}
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      {results.length > 0 && (
        <Section title="نتائج زيارات تنتظر قرارك" count={results.length} hint="النتيجة من المفتش، والقرار لك.">
          <ul className="flex flex-col gap-3">
            {results.map((i) => {
              const office = OFFICES.find((o) => o.id === i.officeId)!;
              return (
                <li key={i.id} className="card-edge card p-4" style={{ ["--edge" as string]: i.outcome === "compliant" ? "var(--color-ok)" : i.outcome === "notes" ? "var(--color-warn)" : "var(--color-risk)" }}>
                  <p className="flex flex-wrap items-center gap-2 font-bold">{office.name} <Chip tone={i.outcome === "compliant" ? "ok" : i.outcome === "notes" ? "warn" : "risk"}>{OUTCOME_LABEL[i.outcome!]}</Chip><span className="text-[12.5px] font-normal text-ink-3">{dateLabel(i.date)}</span></p>
                  <p className="mt-1 text-[14px] text-ink-2">{i.findings}</p>
                  <div className="mt-3"><Attachments refId={`inspection:${i.id}`} account={account} canReview title="ملفات المحضر" emptyText="لم يرفق المفتش ملفات." /></div>
                  <p className="mt-1 text-[12.5px] text-ink-3"><span className="num">{i.checklist.filter((c) => c.answer === "no").length}</span> بند «لا» · <span className="num">{i.interviews?.length ?? 0}</span> مقابلة{i.requests?.length ? ` · مطلوب: ${i.requests.join("، ")}` : ""}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => decide(i.id, office.name, "close")}>أغلق الملف</button>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => decide(i.id, office.name, "notice")}>أشعر المكتب بالملاحظات</button>
                    <button type="button" className="btn btn-quiet btn-sm" onClick={() => decide(i.id, office.name, "follow_up_visit")}>زيارة لاحقة</button>
                  </div>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      <Section title="المكاتب بحسب مؤشرات المتابعة" hint={`الدرجة توصية فقط، وتُقترح زيارة عند ${RISK_INSPECT_AT} فأكثر. نتيجة الزيارة وحدها تغيّر تقييم المكتب.`}
        action={<Explain term="درجة المخاطر">مجموع مؤشرات من بيانات متحقق منها: تقارير متأخرة أو محالة، ونسبة الجلسات غير المؤكدة، ونتيجة آخر زيارة. لا تعني مخالفة.</Explain>}>
        <ul className="flex flex-col gap-3">
          {risk.map(({ office, score, factors }) => {
            const sched = scheduled(office.id);
            const last = lastDone(office.id);
            return (
              <li key={office.id} className="card grid gap-3 p-4 md:grid-cols-[1fr_auto] md:items-center">
                <div>
                  <p className="flex flex-wrap items-center gap-2 font-bold">{office.name} <Chip tone={score >= RISK_INSPECT_AT ? "risk" : score >= 30 ? "warn" : "ok"}>درجة <span className="num">{score}</span></Chip></p>
                  <p className="text-[14px] text-ink-2">{office.city} · {factors.length ? factors.map((f) => f.label).join("، ") : "لا مؤشرات"}</p>
                  <p className="text-[13px] text-ink-3">آخر زيارة: {last ? `${dateLabel(last.date)} · ${OUTCOME_LABEL[last.outcome!]}${last.findings ? ` · ${last.findings}` : ""}` : "لم يُزر بعد"}</p>
                </div>
                {sched ? <Chip tone="info"><MapPinned size={14} aria-hidden="true" /> زيارة مجدولة {dateLabel(sched.date)}</Chip>
                  : <button type="button" className="btn btn-quiet" onClick={() => assign(office, factors.length ? `مؤشرات المتابعة: ${factors.map((f) => f.label).join("، ")}` : "زيارة دورية", score)}>أسند زيارة</button>}
              </li>
            );
          })}
        </ul>
      </Section>
    </div>
  );
}
